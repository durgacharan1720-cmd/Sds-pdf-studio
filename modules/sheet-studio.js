/* === Sheet Studio Lazy Module (SDS PDF Studio v9.0-r1) === */

/* --- [block 14] inline --- */
;
(function initV6SprintS5Sheets() {
      const byId = (id) => document.getElementById(id);
      const TOTAL_ROWS = 1000;
      const TOTAL_COLS = 52;
      const DEFAULT_COL_W = 96;
      const DEFAULT_ROW_H = 26;
      const HDR_W = 48;
      const HDR_H = 26;
      const EXCEL_ERRORS = new Set(['#DIV/0!', '#VALUE!', '#REF!', '#NAME?', '#N/A', '#NUM!', '#CYCLE!']);
      const ERR_HINTS = {
        '#DIV/0!': 'Division by zero',
        '#VALUE!': 'Invalid value or operand type',
        '#REF!': 'Invalid or deleted cell reference',
        '#NAME?': 'Unknown function or identifier',
        '#N/A': 'Value not available',
        '#NUM!': 'Invalid numeric argument or overflow',
        '#CYCLE!': 'Circular reference detected',
      };

      // ===== 1. Address, Range & Reference Shifting Helpers =====
      function colIndexToLabel(idx) {
        let n = idx + 1, out = '';
        while (n > 0) {
          const rem = (n - 1) % 26;
          out = String.fromCharCode(65 + rem) + out;
          n = Math.floor((n - 1) / 26);
        }
        return out;
      }

      function labelToColIndex(lbl) {
        const s = String(lbl || '').toUpperCase().trim();
        if (!/^[A-Z]+$/.test(s)) return -1;
        let n = 0;
        for (let i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64);
        return n - 1;
      }

      function cellKey(r, c) { return r + ',' + c; }

      function parseCellRef(raw) {
        const m = String(raw || '').trim().match(/^(?:(?:'((?:[^']|'')+)'|([A-Za-z_][A-Za-z0-9_ ]*))!)?(\$?)([A-Za-z]+)(\$?)(\d+)$/);
        if (!m) return null;
        const sheet = m[1] ? m[1].replace(/''/g, "'") : (m[2] || null);
        const col = labelToColIndex(m[4]);
        const row = parseInt(m[6], 10) - 1;
        if (col < 0 || row < 0) return null;
        return { sheet, absCol: m[3] === '$', col, absRow: m[5] === '$', row };
      }

      function formatCellRef(ref) {
        const prefix = ref.sheet
          ? (/^[A-Za-z_][A-Za-z0-9_]*$/.test(ref.sheet) ? ref.sheet + '!' : "'" + ref.sheet.replace(/'/g, "''") + "'!")
          : '';
        return prefix + (ref.absCol ? '$' : '') + colIndexToLabel(ref.col) + (ref.absRow ? '$' : '') + (ref.row + 1);
      }

      const REF_TOKEN_RE = /^(?:(?:'(?:[^']|'')+'|[A-Za-z_][A-Za-z0-9_]*)!)?\$?[A-Za-z]+\$?\d+(?::(?:(?:'(?:[^']|'')+'|[A-Za-z_][A-Za-z0-9_]*)!)?\$?[A-Za-z]+\$?\d+)?(?![A-Za-z0-9_(])/;

      function rewriteFormulaForOffset(formula, dRow, dCol) {
        const src = String(formula || '');
        if (!src.startsWith('=')) return src;
        let out = '', i = 0;
        while (i < src.length) {
          if (src[i] === '"') {
            let j = i + 1;
            while (j < src.length) {
              if (src[j] === '"' && src[j + 1] === '"') { j += 2; continue; }
              if (src[j] === '"') { j++; break; }
              j++;
            }
            out += src.slice(i, j); i = j; continue;
          }
          const rm = src.slice(i).match(REF_TOKEN_RE);
          if (rm && (i === 0 || !/[A-Za-z0-9_.]/.test(src[i - 1]))) {
            const parts = rm[0].split(':');
            const p1 = parseCellRef(parts[0]);
            const p2 = parts[1] ? parseCellRef(parts[1]) : null;
            if (p1 && p1.col < 16384 && p1.row < 1048576) {
              const shiftOne = (p) => {
                const nr = p.absRow ? p.row : p.row + dRow;
                const nc = p.absCol ? p.col : p.col + dCol;
                return (nr < 0 || nc < 0) ? null : { ...p, row: nr, col: nc };
              };
              const s1 = shiftOne(p1);
              if (p2) {
                const s2 = shiftOne(p2);
                out += (!s1 || !s2) ? '#REF!' : (formatCellRef(s1) + ':' + formatCellRef(s2));
              } else {
                out += !s1 ? '#REF!' : formatCellRef(s1);
              }
              i += rm[0].length;
              continue;
            }
          }
          out += src[i]; i++;
        }
        return out;
      }

      function shiftFormulaOnInsertDelete(formula, targetSheet, currentSheet, axis, index, delta) {
        const src = String(formula || '');
        if (!src.startsWith('=')) return src;
        let out = '', i = 0;
        while (i < src.length) {
          if (src[i] === '"') {
            let j = i + 1;
            while (j < src.length) {
              if (src[j] === '"' && src[j + 1] === '"') { j += 2; continue; }
              if (src[j] === '"') { j++; break; }
              j++;
            }
            out += src.slice(i, j); i = j; continue;
          }
          const rm = src.slice(i).match(REF_TOKEN_RE);
          if (rm && (i === 0 || !/[A-Za-z0-9_.]/.test(src[i - 1]))) {
            const parts = rm[0].split(':');
            const p1 = parseCellRef(parts[0]);
            const p2 = parts[1] ? parseCellRef(parts[1]) : null;
            if (p1) {
              const effSheet1 = p1.sheet || currentSheet;
              const effSheet2 = p2 ? (p2.sheet || p1.sheet || currentSheet) : null;
              if (p2) {
                if (effSheet1 === targetSheet && effSheet2 === targetSheet) {
                  const k = axis === 'row' ? 'row' : 'col';
                  let a = p1[k], b = p2[k];
                  const swapped = a > b;
                  let lo = Math.min(a, b), hi = Math.max(a, b);
                  if (delta > 0) {
                    if (lo >= index) lo += delta;
                    if (hi >= index) hi += delta;
                  } else if (delta < 0) {
                    if (lo === index && hi === index) {
                      out += '#REF!'; i += rm[0].length; continue;
                    }
                    if (index < lo) { lo += delta; hi += delta; }
                    else if (index === lo) { hi += delta; }
                    else if (index > lo && index <= hi) { hi += delta; }
                  }
                  p1[k] = swapped ? hi : lo;
                  p2[k] = swapped ? lo : hi;
                  out += formatCellRef(p1) + ':' + formatCellRef(p2);
                  i += rm[0].length; continue;
                }
              } else if (effSheet1 === targetSheet) {
                const k = axis === 'row' ? 'row' : 'col';
                const pos = p1[k];
                if (delta < 0 && pos === index) { out += '#REF!'; i += rm[0].length; continue; }
                if (delta > 0 && pos >= index) p1[k] += delta;
                else if (delta < 0 && pos > index) p1[k] += delta;
                out += formatCellRef(p1);
                i += rm[0].length; continue;
              }
            }
          }
          out += src[i]; i++;
        }
        return out;
      }

      function renameSheetInFormulas(wb, oldName, newName) {
        const oldLow = String(oldName || '').toLowerCase();
        (wb.sheets || []).forEach((sh) => {
          Object.keys(sh.cells || {}).forEach((k) => {
            const src = sh.cells[k];
            if (typeof src !== 'string' || !src.startsWith('=')) return;
            let out = '', i = 0;
            while (i < src.length) {
              if (src[i] === '"') {
                let j = i + 1;
                while (j < src.length) {
                  if (src[j] === '"' && src[j + 1] === '"') { j += 2; continue; }
                  if (src[j] === '"') { j++; break; }
                  j++;
                }
                out += src.slice(i, j); i = j; continue;
              }
              const rm = src.slice(i).match(REF_TOKEN_RE);
              if (rm && (i === 0 || !/[A-Za-z0-9_.]/.test(src[i - 1]))) {
                const parts = rm[0].split(':').map((pt) => {
                  const p = parseCellRef(pt);
                  if (p && p.sheet && p.sheet.toLowerCase() === oldLow) {
                    return formatCellRef({ ...p, sheet: newName });
                  }
                  return pt;
                });
                out += parts.join(':');
                i += rm[0].length; continue;
              }
              out += src[i]; i++;
            }
            sh.cells[k] = out;
          });
        });
      }

      // ===== 2. Pure AST Tokenizer, Shunting-Yard Parser & Dependency Evaluator =====
      function isErr(v) { return typeof v === 'string' && EXCEL_ERRORS.has(v); }

      function tokenizeFormula(formula) {
        const src = String(formula || '').trim();
        if (!src.startsWith('=')) return [];
        const s = src.slice(1);
        const tokens = [];
        let i = 0;
        while (i < s.length) {
          const ch = s[i];
          if (/\s/.test(ch)) { i++; continue; }
          if (ch === '"') {
            let val = ''; i++;
            while (i < s.length) {
              if (s[i] === '"' && s[i + 1] === '"') { val += '"'; i += 2; continue; }
              if (s[i] === '"') { i++; break; }
              val += s[i++];
            }
            tokens.push({ type: 'STRING', value: val }); continue;
          }
          if (ch === '#') {
            const em = s.slice(i).match(/^#(?:DIV\/0!|VALUE!|REF!|NAME\?|N\/A|NUM!|CYCLE!)/i);
            if (em) { tokens.push({ type: 'ERROR', value: em[0].toUpperCase() }); i += em[0].length; continue; }
          }
          if (ch === '%') {
            tokens.push({ type: 'POSTFIX', value: '%' }); i++; continue;
          }
          if (/[0-9.]/.test(ch)) {
            const nm = s.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
            if (nm) {
              tokens.push({ type: 'NUMBER', value: parseFloat(nm[0]) });
              i += nm[0].length;
              continue;
            }
          }
          const two = s.slice(i, i + 2);
          if (two === '<>' || two === '<=' || two === '>=') {
            tokens.push({ type: 'OP', value: two }); i += 2; continue;
          }
          if ('+-*/^&=<>'.includes(ch)) {
            tokens.push({ type: 'OP', value: ch }); i++; continue;
          }
          if (ch === '(' || ch === ')' || ch === ',' || ch === ':') {
            tokens.push({ type: ch, value: ch }); i++; continue;
          }
          // Quoted sheet ref: 'My Sheet'!$A$1
          if (ch === "'") {
            const qm = s.slice(i).match(/^'(?:[^']|'')+'!\$?[A-Za-z]+\$?\d+/);
            if (qm) { tokens.push({ type: 'CELL', value: qm[0] }); i += qm[0].length; continue; }
          }
          // Identifier, cell ref, boolean, or function name
          const im = s.slice(i).match(/^(?:[A-Za-z_][A-Za-z0-9_]*!)?\$?[A-Za-z_][A-Za-z0-9_.$]*/);
          if (im) {
            const raw = im[0];
            i += raw.length;
            let k = i; while (k < s.length && /\s/.test(s[k])) k++;
            if (s[k] === '(' && !raw.includes('!') && !raw.includes('$')) {
              tokens.push({ type: 'FUNC', value: raw.toUpperCase() });
            } else if (/^(?:TRUE|FALSE)$/i.test(raw)) {
              tokens.push({ type: 'BOOL', value: raw.toUpperCase() === 'TRUE' });
            } else if (parseCellRef(raw)) {
              tokens.push({ type: 'CELL', value: raw });
            } else {
              tokens.push({ type: 'IDENT', value: raw });
            }
            continue;
          }
          tokens.push({ type: 'ERROR', value: '#VALUE!' });
          i++;
        }
        return tokens;
      }

      // Shunting-Yard parser compiling tokens into a pure AST
      const OP_PREC = {
        '=': 1, '<>': 1, '<': 1, '<=': 1, '>': 1, '>=': 1,
        '&': 2,
        '+': 3, '-': 3,
        '*': 4, '/': 4,
        '^': 5,
        'u+': 6, 'u-': 6,
        '%': 7,
        ':': 8,
      };
      const RIGHT_ASSOC = new Set(['^', 'u+', 'u-']);

      function parseFormulaToAst(tokens) {
        const output = [];
        const ops = [];
        const argCounts = [];
        let expectOperand = true;

        const applyOp = (opTok) => {
          if (opTok.type === 'FUNC') {
            const argc = argCounts.pop() || 0;
            const args = [];
            for (let k = 0; k < argc; k++) args.unshift(output.pop());
            output.push({ type: 'FuncCall', name: opTok.value, args });
            return;
          }
          if (opTok.value === 'u+' || opTok.value === 'u-' || opTok.value === '%') {
            const a = output.pop();
            if (!a) throw new Error('#VALUE!');
            output.push({ type: 'UnaryOp', op: opTok.value, arg: a });
            return;
          }
          if (opTok.value === ':') {
            const b = output.pop(), a = output.pop();
            if (!a || !b || a.type !== 'CellRef' || b.type !== 'CellRef') throw new Error('#REF!');
            output.push({ type: 'RangeRef', start: a.ref, end: b.ref });
            return;
          }
          const right = output.pop(), left = output.pop();
          if (!left || !right) throw new Error('#VALUE!');
          output.push({ type: 'BinaryOp', op: opTok.value, left, right });
        };

        for (let i = 0; i < tokens.length; i++) {
          const t = tokens[i];
          if (t.type === 'NUMBER') { output.push({ type: 'Number', value: t.value }); expectOperand = false; }
          else if (t.type === 'STRING') { output.push({ type: 'String', value: t.value }); expectOperand = false; }
          else if (t.type === 'BOOL') { output.push({ type: 'Boolean', value: t.value }); expectOperand = false; }
          else if (t.type === 'ERROR') { output.push({ type: 'Error', value: t.value }); expectOperand = false; }
          else if (t.type === 'IDENT') { output.push({ type: 'Ident', name: t.value }); expectOperand = false; }
          else if (t.type === 'CELL') { output.push({ type: 'CellRef', ref: parseCellRef(t.value), raw: t.value }); expectOperand = false; }
          else if (t.type === 'FUNC') {
            ops.push(t);
            expectOperand = true;
          } else if (t.type === '(') {
            const isFuncCall = ops.length && ops[ops.length - 1].type === 'FUNC';
            if (isFuncCall) {
              const nextIsClose = tokens[i + 1] && tokens[i + 1].type === ')';
              argCounts.push(nextIsClose ? 0 : 1);
            }
            ops.push(t);
            expectOperand = true;
          } else if (t.type === ',') {
            if (expectOperand) output.push({ type: 'Empty' });
            while (ops.length && ops[ops.length - 1].type !== '(') applyOp(ops.pop());
            if (!ops.length) throw new Error('#VALUE!');
            if (argCounts.length) argCounts[argCounts.length - 1]++;
            expectOperand = true;
          } else if (t.type === ')') {
            if (expectOperand && tokens[i - 1] && tokens[i - 1].type === ',') output.push({ type: 'Empty' });
            while (ops.length && ops[ops.length - 1].type !== '(') applyOp(ops.pop());
            if (!ops.length) throw new Error('#VALUE!');
            ops.pop();
            if (ops.length && ops[ops.length - 1].type === 'FUNC') applyOp(ops.pop());
            expectOperand = false;
          } else if (t.type === 'POSTFIX') {
            const pOp = { type: 'OP', value: '%' };
            while (ops.length && ops[ops.length - 1].type === 'OP' && OP_PREC[ops[ops.length - 1].value] >= OP_PREC['%']) {
              applyOp(ops.pop());
            }
            ops.push(pOp);
            expectOperand = false;
          } else if (t.type === 'OP' || t.type === ':') {
            let opVal = t.value;
            if ((opVal === '+' || opVal === '-') && expectOperand) opVal = 'u' + opVal;
            const curPrec = OP_PREC[opVal] || 0;
            while (ops.length && (ops[ops.length - 1].type === 'OP' || ops[ops.length - 1].type === ':')) {
              const topVal = ops[ops.length - 1].value;
              const topPrec = OP_PREC[topVal] || 0;
              if ((!RIGHT_ASSOC.has(opVal) && topPrec >= curPrec) || (RIGHT_ASSOC.has(opVal) && topPrec > curPrec)) {
                applyOp(ops.pop());
              } else break;
            }
            ops.push({ type: 'OP', value: opVal });
            expectOperand = true;
          }
        }
        while (ops.length) {
          const top = ops.pop();
          if (top.type === '(') throw new Error('#VALUE!');
          applyOp(top);
        }
        if (output.length !== 1) throw new Error('#VALUE!');
        return output[0];
      }

      // Date helpers (Excel serial epoch 1899-12-30 UTC)
      const MS_DAY = 86400000;
      const EPOCH_MS = Date.UTC(1899, 11, 30);
      function dateToSerial(y, m, d) { return Math.floor((Date.UTC(y, m - 1, d) - EPOCH_MS) / MS_DAY); }
      function serialToDate(serial) { return new Date(EPOCH_MS + Math.floor(serial) * MS_DAY); }
      function toSerial(v) {
        if (typeof v === 'number' && Number.isFinite(v)) return v;
        if (typeof v === 'string') {
          const m = v.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
          if (m) return dateToSerial(parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10));
          const n = Number(v);
          if (v.trim() !== '' && Number.isFinite(n)) return n;
        }
        return NaN;
      }

      function toNum(v) {
        if (v === null || v === undefined || v === '') return 0;
        if (typeof v === 'number') return v;
        if (typeof v === 'boolean') return v ? 1 : 0;
        const n = Number(String(v).trim());
        return Number.isFinite(n) ? n : NaN;
      }

      function toStr(v) {
        if (v === null || v === undefined) return '';
        if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
        return String(v);
      }

      function toBool(v) {
        if (typeof v === 'boolean') return v;
        if (typeof v === 'number') return v !== 0;
        if (typeof v === 'string') {
          if (/^true$/i.test(v)) return true;
          if (/^false$/i.test(v)) return false;
        }
        return NaN;
      }

      function matchesCriteria(val, crit) {
        if (crit === null || crit === undefined) return val === '' || val === null || val === undefined;
        if (typeof crit === 'number' || typeof crit === 'boolean') {
          if (typeof val === 'number') return val === Number(crit);
          return toStr(val).toLowerCase() === toStr(crit).toLowerCase();
        }
        const cs = String(crit);
        const opM = cs.match(/^(<>|<=|>=|<|>|=)(.*)$/);
        if (opM) {
          const op = opM[1], rhsRaw = opM[2];
          const rhsNum = Number(rhsRaw);
          const lhsNum = typeof val === 'number' ? val : (val !== '' && val !== null && Number.isFinite(Number(val)) ? Number(val) : NaN);
          const useNum = rhsRaw !== '' && Number.isFinite(rhsNum) && Number.isFinite(lhsNum);
          const a = useNum ? lhsNum : toStr(val).toLowerCase();
          const b = useNum ? rhsNum : rhsRaw.toLowerCase();
          if (op === '=') return a === b;
          if (op === '<>') return a !== b;
          if (op === '<') return a < b;
          if (op === '<=') return a <= b;
          if (op === '>') return a > b;
          if (op === '>=') return a >= b;
        }
        if (cs.includes('*') || cs.includes('?')) {
          const re = new RegExp('^' + cs.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
          return re.test(toStr(val));
        }
        return toStr(val).toLowerCase() === cs.toLowerCase();
      }

      function flattenValues(args, evalNode) {
        const out = [];
        for (const a of args) {
          const v = evalNode(a);
          if (v && v.__range) {
            for (const item of v.values) out.push(item);
          } else {
            out.push(v);
          }
        }
        return out;
      }

      const FUNCTIONS = {
        SUM: (args, ev) => {
          const vals = flattenValues(args, ev);
          let s = 0;
          for (const v of vals) {
            if (isErr(v)) return v;
            if (typeof v === 'number') s += v;
          }
          return s;
        },
        AVERAGE: (args, ev) => {
          const vals = flattenValues(args, ev);
          let s = 0, n = 0;
          for (const v of vals) {
            if (isErr(v)) return v;
            if (typeof v === 'number') { s += v; n++; }
          }
          return n === 0 ? '#DIV/0!' : s / n;
        },
        MIN: (args, ev) => {
          const vals = flattenValues(args, ev);
          let m = Infinity;
          for (const v of vals) {
            if (isErr(v)) return v;
            if (typeof v === 'number' && v < m) m = v;
          }
          return m === Infinity ? 0 : m;
        },
        MAX: (args, ev) => {
          const vals = flattenValues(args, ev);
          let m = -Infinity;
          for (const v of vals) {
            if (isErr(v)) return v;
            if (typeof v === 'number' && v > m) m = v;
          }
          return m === -Infinity ? 0 : m;
        },
        COUNT: (args, ev) => {
          let n = 0;
          for (const v of flattenValues(args, ev)) {
            if (typeof v === 'number') n++;
          }
          return n;
        },
        COUNTA: (args, ev) => {
          let n = 0;
          for (const v of flattenValues(args, ev)) {
            if (v !== null && v !== undefined && v !== '') n++;
          }
          return n;
        },
        COUNTBLANK: (args, ev) => {
          let n = 0;
          for (const v of flattenValues(args, ev)) {
            if (v === null || v === undefined || v === '') n++;
          }
          return n;
        },
        PRODUCT: (args, ev) => {
          const vals = flattenValues(args, ev);
          let p = 1, found = false;
          for (const v of vals) {
            if (isErr(v)) return v;
            if (typeof v === 'number') { p *= v; found = true; }
          }
          return found ? p : 0;
        },
        MEDIAN: (args, ev) => {
          const nums = [];
          for (const v of flattenValues(args, ev)) {
            if (isErr(v)) return v;
            if (typeof v === 'number') nums.push(v);
          }
          if (!nums.length) return '#NUM!';
          nums.sort((a, b) => a - b);
          const mid = Math.floor(nums.length / 2);
          return nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
        },
        SUMPRODUCT: (args, ev) => {
          if (!args.length) return '#VALUE!';
          const arrs = args.map((a) => {
            const v = ev(a);
            return v && v.__range ? v.values : [v];
          });
          const len = arrs[0].length;
          if (arrs.some((a) => a.length !== len)) return '#VALUE!';
          let total = 0;
          for (let i = 0; i < len; i++) {
            let prod = 1;
            for (const a of arrs) {
              const v = a[i];
              if (isErr(v)) return v;
              prod *= (typeof v === 'number' ? v : 0);
            }
            total += prod;
          }
          return total;
        },
        ROUND: (args, ev) => {
          const v0 = ev(args[0]), v1 = ev(args[1] || { type: 'Number', value: 0 });
          if (isErr(v0)) return v0; if (isErr(v1)) return v1;
          const n = toNum(v0), d = Math.trunc(toNum(v1));
          if (Number.isNaN(n) || Number.isNaN(d)) return '#VALUE!';
          const f = Math.pow(10, d);
          return Math.round(n * f) / f;
        },
        ROUNDUP: (args, ev) => {
          const v0 = ev(args[0]), v1 = ev(args[1] || { type: 'Number', value: 0 });
          if (isErr(v0)) return v0; if (isErr(v1)) return v1;
          const n = toNum(v0), d = Math.trunc(toNum(v1));
          if (Number.isNaN(n) || Number.isNaN(d)) return '#VALUE!';
          const f = Math.pow(10, d);
          return (n >= 0 ? Math.ceil(n * f) : Math.floor(n * f)) / f;
        },
        ROUNDDOWN: (args, ev) => {
          const v0 = ev(args[0]), v1 = ev(args[1] || { type: 'Number', value: 0 });
          if (isErr(v0)) return v0; if (isErr(v1)) return v1;
          const n = toNum(v0), d = Math.trunc(toNum(v1));
          if (Number.isNaN(n) || Number.isNaN(d)) return '#VALUE!';
          const f = Math.pow(10, d);
          return Math.trunc(n * f) / f;
        },
        INT: (args, ev) => { const v = ev(args[0]); if (isErr(v)) return v; const n = toNum(v); return Number.isNaN(n) ? '#VALUE!' : Math.floor(n); },
        ABS: (args, ev) => { const v = ev(args[0]); if (isErr(v)) return v; const n = toNum(v); return Number.isNaN(n) ? '#VALUE!' : Math.abs(n); },
        MOD: (args, ev) => {
          const v0 = ev(args[0]), v1 = ev(args[1]);
          if (isErr(v0)) return v0; if (isErr(v1)) return v1;
          const n = toNum(v0), d = toNum(v1);
          if (Number.isNaN(n) || Number.isNaN(d)) return '#VALUE!';
          if (d === 0) return '#DIV/0!';
          return n - d * Math.floor(n / d);
        },
        POWER: (args, ev) => {
          const v0 = ev(args[0]), v1 = ev(args[1]);
          if (isErr(v0)) return v0; if (isErr(v1)) return v1;
          const a = toNum(v0), b = toNum(v1);
          if (Number.isNaN(a) || Number.isNaN(b)) return '#VALUE!';
          const r = Math.pow(a, b);
          return Number.isFinite(r) ? r : '#NUM!';
        },
        SQRT: (args, ev) => {
          const v = ev(args[0]); if (isErr(v)) return v;
          const n = toNum(v);
          if (Number.isNaN(n)) return '#VALUE!';
          return n < 0 ? '#NUM!' : Math.sqrt(n);
        },
        COUNTIF: (args, ev) => {
          if (args.length < 2) return '#VALUE!';
          const r = ev(args[0]), c = ev(args[1]);
          if (isErr(c)) return c;
          const vals = r && r.__range ? r.values : [r];
          return vals.filter((v) => matchesCriteria(v, c)).length;
        },
        COUNTIFS: (args, ev) => {
          if (args.length < 2 || args.length % 2 !== 0) return '#VALUE!';
          const pairs = [];
          for (let i = 0; i < args.length; i += 2) {
            const r = ev(args[i]), c = ev(args[i + 1]);
            if (isErr(c)) return c;
            pairs.push({ vals: r && r.__range ? r.values : [r], crit: c });
          }
          const len = pairs[0].vals.length;
          if (pairs.some((p) => p.vals.length !== len)) return '#VALUE!';
          let cnt = 0;
          for (let i = 0; i < len; i++) {
            if (pairs.every((p) => matchesCriteria(p.vals[i], p.crit))) cnt++;
          }
          return cnt;
        },
        SUMIF: (args, ev) => {
          if (args.length < 2) return '#VALUE!';
          const r = ev(args[0]), c = ev(args[1]), sr = args[2] ? ev(args[2]) : r;
          if (isErr(c)) return c;
          const vals = r && r.__range ? r.values : [r];
          const svals = sr && sr.__range ? sr.values : [sr];
          let sum = 0;
          for (let i = 0; i < vals.length; i++) {
            if (matchesCriteria(vals[i], c)) {
              if (isErr(svals[i])) return svals[i];
              if (typeof svals[i] === 'number') sum += svals[i];
            }
          }
          return sum;
        },
        SUMIFS: (args, ev) => {
          if (args.length < 3 || (args.length - 1) % 2 !== 0) return '#VALUE!';
          const sr = ev(args[0]);
          const svals = sr && sr.__range ? sr.values : [sr];
          const pairs = [];
          for (let i = 1; i < args.length; i += 2) {
            const r = ev(args[i]), c = ev(args[i + 1]);
            if (isErr(c)) return c;
            pairs.push({ vals: r && r.__range ? r.values : [r], crit: c });
          }
          if (pairs.some((p) => p.vals.length !== svals.length)) return '#VALUE!';
          let sum = 0;
          for (let i = 0; i < svals.length; i++) {
            if (pairs.every((p) => matchesCriteria(p.vals[i], p.crit))) {
              if (isErr(svals[i])) return svals[i];
              if (typeof svals[i] === 'number') sum += svals[i];
            }
          }
          return sum;
        },
        AVERAGEIF: (args, ev) => {
          if (args.length < 2) return '#VALUE!';
          const r = ev(args[0]), c = ev(args[1]), ar = args[2] ? ev(args[2]) : r;
          if (isErr(c)) return c;
          const vals = r && r.__range ? r.values : [r];
          const avals = ar && ar.__range ? ar.values : [ar];
          let sum = 0, cnt = 0;
          for (let i = 0; i < vals.length; i++) {
            if (matchesCriteria(vals[i], c)) {
              if (isErr(avals[i])) return avals[i];
              if (typeof avals[i] === 'number') { sum += avals[i]; cnt++; }
            }
          }
          return cnt === 0 ? '#DIV/0!' : sum / cnt;
        },
        AVERAGEIFS: (args, ev) => {
          if (args.length < 3 || (args.length - 1) % 2 !== 0) return '#VALUE!';
          const ar = ev(args[0]);
          const avals = ar && ar.__range ? ar.values : [ar];
          const pairs = [];
          for (let i = 1; i < args.length; i += 2) {
            const r = ev(args[i]), c = ev(args[i + 1]);
            if (isErr(c)) return c;
            pairs.push({ vals: r && r.__range ? r.values : [r], crit: c });
          }
          if (pairs.some((p) => p.vals.length !== avals.length)) return '#VALUE!';
          let sum = 0, cnt = 0;
          for (let i = 0; i < avals.length; i++) {
            if (pairs.every((p) => matchesCriteria(p.vals[i], p.crit))) {
              if (isErr(avals[i])) return avals[i];
              if (typeof avals[i] === 'number') { sum += avals[i]; cnt++; }
            }
          }
          return cnt === 0 ? '#DIV/0!' : sum / cnt;
        },
        IF: (args, ev) => {
          if (args.length < 2) return '#VALUE!';
          const cond = ev(args[0]);
          if (isErr(cond)) return cond;
          const b = toBool(cond);
          if (Number.isNaN(b)) return '#VALUE!';
          return b ? ev(args[1]) : (args[2] ? ev(args[2]) : false);
        },
        IFS: (args, ev) => {
          if (args.length < 2 || args.length % 2 !== 0) return '#VALUE!';
          for (let i = 0; i < args.length; i += 2) {
            const c = ev(args[i]);
            if (isErr(c)) return c;
            if (toBool(c) === true) return ev(args[i + 1]);
          }
          return '#N/A';
        },
        AND: (args, ev) => {
          const vals = flattenValues(args, ev);
          let hasBool = false;
          for (const v of vals) {
            if (isErr(v)) return v;
            if (v === '' || v === null) continue;
            const b = toBool(v);
            if (!Number.isNaN(b)) { hasBool = true; if (!b) return false; }
          }
          return hasBool ? true : '#VALUE!';
        },
        OR: (args, ev) => {
          const vals = flattenValues(args, ev);
          let hasBool = false;
          for (const v of vals) {
            if (isErr(v)) return v;
            if (v === '' || v === null) continue;
            const b = toBool(v);
            if (!Number.isNaN(b)) { hasBool = true; if (b) return true; }
          }
          return hasBool ? false : '#VALUE!';
        },
        NOT: (args, ev) => {
          const v = ev(args[0]);
          if (isErr(v)) return v;
          const b = toBool(v);
          return Number.isNaN(b) ? '#VALUE!' : !b;
        },
        XOR: (args, ev) => {
          let trues = 0;
          for (const v of flattenValues(args, ev)) {
            if (isErr(v)) return v;
            const b = toBool(v);
            if (b === true) trues++;
          }
          return trues % 2 === 1;
        },
        IFERROR: (args, ev) => {
          const v = ev(args[0]);
          return isErr(v) ? (args[1] ? ev(args[1]) : '') : v;
        },
        IFNA: (args, ev) => {
          const v = ev(args[0]);
          return v === '#N/A' ? (args[1] ? ev(args[1]) : '') : v;
        },
        ISBLANK: (args, ev) => { const v = ev(args[0]); return v === '' || v === null || v === undefined; },
        ISNUMBER: (args, ev) => typeof ev(args[0]) === 'number',
        ISTEXT: (args, ev) => { const v = ev(args[0]); return typeof v === 'string' && !isErr(v); },
        ISERROR: (args, ev) => isErr(ev(args[0])),
        CONCAT: (args, ev) => {
          const vals = flattenValues(args, ev);
          for (const v of vals) if (isErr(v)) return v;
          return vals.map(toStr).join('');
        },
        CONCATENATE: (args, ev) => FUNCTIONS.CONCAT(args, ev),
        TEXTJOIN: (args, ev) => {
          if (args.length < 3) return '#VALUE!';
          const dVal = ev(args[0]), igVal = ev(args[1]);
          if (isErr(dVal)) return dVal; if (isErr(igVal)) return igVal;
          const delim = toStr(dVal);
          const ignoreEmpty = Boolean(toBool(igVal));
          const vals = flattenValues(args.slice(2), ev);
          for (const v of vals) if (isErr(v)) return v;
          const parts = vals.map(toStr).filter((s) => !ignoreEmpty || s !== '');
          return parts.join(delim);
        },
        LEFT: (args, ev) => {
          const v0 = ev(args[0]), v1 = args[1] ? ev(args[1]) : 1;
          if (isErr(v0)) return v0; if (isErr(v1)) return v1;
          const s = toStr(v0), n = Math.trunc(toNum(v1));
          return (Number.isNaN(n) || n < 0) ? '#VALUE!' : s.slice(0, n);
        },
        RIGHT: (args, ev) => {
          const v0 = ev(args[0]), v1 = args[1] ? ev(args[1]) : 1;
          if (isErr(v0)) return v0; if (isErr(v1)) return v1;
          const s = toStr(v0), n = Math.trunc(toNum(v1));
          return (Number.isNaN(n) || n < 0) ? '#VALUE!' : (n === 0 ? '' : s.slice(-n));
        },
        MID: (args, ev) => {
          const v0 = ev(args[0]), v1 = ev(args[1]), v2 = ev(args[2]);
          if (isErr(v0)) return v0; if (isErr(v1)) return v1; if (isErr(v2)) return v2;
          const s = toStr(v0), st = Math.trunc(toNum(v1)), n = Math.trunc(toNum(v2));
          if (Number.isNaN(st) || Number.isNaN(n) || st < 1 || n < 0) return '#VALUE!';
          return s.slice(st - 1, st - 1 + n);
        },
        LEN: (args, ev) => { const v = ev(args[0]); return isErr(v) ? v : toStr(v).length; },
        TRIM: (args, ev) => { const v = ev(args[0]); return isErr(v) ? v : toStr(v).trim().replace(/\s+/g, ' '); },
        UPPER: (args, ev) => { const v = ev(args[0]); return isErr(v) ? v : toStr(v).toUpperCase(); },
        LOWER: (args, ev) => { const v = ev(args[0]); return isErr(v) ? v : toStr(v).toLowerCase(); },
        PROPER: (args, ev) => { const v = ev(args[0]); return isErr(v) ? v : toStr(v).toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()); },
        SUBSTITUTE: (args, ev) => {
          const v0 = ev(args[0]), v1 = ev(args[1]), v2 = ev(args[2]);
          if (isErr(v0)) return v0; if (isErr(v1)) return v1; if (isErr(v2)) return v2;
          const s = toStr(v0), oldT = toStr(v1), newT = toStr(v2);
          if (!oldT) return s;
          if (args[3]) {
            const v3 = ev(args[3]); if (isErr(v3)) return v3;
            const nth = Math.trunc(toNum(v3));
            if (nth < 1 || Number.isNaN(nth)) return '#VALUE!';
            let count = 0;
            return s.replace(new RegExp(oldT.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), (m) => (++count === nth ? newT : m));
          }
          return s.split(oldT).join(newT);
        },
        FIND: (args, ev) => {
          const v0 = ev(args[0]), v1 = ev(args[1]), v2 = args[2] ? ev(args[2]) : 1;
          if (isErr(v0)) return v0; if (isErr(v1)) return v1; if (isErr(v2)) return v2;
          const needle = toStr(v0), hay = toStr(v1), st = Math.trunc(toNum(v2));
          if (st < 1 || Number.isNaN(st)) return '#VALUE!';
          const idx = hay.indexOf(needle, st - 1);
          return idx === -1 ? '#VALUE!' : idx + 1;
        },
        SEARCH: (args, ev) => {
          const v0 = ev(args[0]), v1 = ev(args[1]), v2 = args[2] ? ev(args[2]) : 1;
          if (isErr(v0)) return v0; if (isErr(v1)) return v1; if (isErr(v2)) return v2;
          const pat = toStr(v0), hay = toStr(v1), st = Math.trunc(toNum(v2));
          if (st < 1 || Number.isNaN(st)) return '#VALUE!';
          const sub = hay.slice(st - 1);
          if (/[*?~]/.test(pat)) {
            let reStr = '';
            for (let i = 0; i < pat.length; i++) {
              if (pat[i] === '~' && i + 1 < pat.length) { reStr += pat[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
              else if (pat[i] === '*') reStr += '.*?';
              else if (pat[i] === '?') reStr += '.';
              else reStr += pat[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            }
            const m = new RegExp(reStr, 'i').exec(sub);
            return m ? (st + m.index) : '#VALUE!';
          }
          const idx = sub.toLowerCase().indexOf(pat.toLowerCase());
          return idx === -1 ? '#VALUE!' : st + idx;
        },
        VALUE: (args, ev) => {
          const v = ev(args[0]); if (isErr(v)) return v;
          const raw = toStr(v).trim();
          const isPct = raw.endsWith('%');
          const n = Number(raw.replace(/[$,%\s]/g, ''));
          return Number.isFinite(n) ? (isPct ? n / 100 : n) : '#VALUE!';
        },
        TEXT: (args, ev) => {
          const v = ev(args[0]), fRaw = ev(args[1]);
          if (isErr(v)) return v; if (isErr(fRaw)) return fRaw;
          const fmt = toStr(fRaw);
          if (typeof v === 'number') {
            if (/yyyy/i.test(fmt)) {
              const d = serialToDate(v);
              return fmt.replace(/yyyy/i, String(d.getUTCFullYear())).replace(/mm/i, String(d.getUTCMonth() + 1).padStart(2, '0')).replace(/dd/i, String(d.getUTCDate()).padStart(2, '0'));
            }
            const dec = fmt.includes('.') ? (fmt.split('.')[1] || '').replace(/[^0#]/g, '').length : 0;
            if (fmt.includes('%')) return (v * 100).toFixed(dec) + '%';
            if (fmt.includes(',')) {
              return v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
            }
            if (/^0+$/.test(fmt)) {
              const sign = v < 0 ? '-' : '';
              return sign + String(Math.round(Math.abs(v))).padStart(fmt.length, '0');
            }
            if (fmt.includes('.')) return v.toFixed(dec);
          }
          return toStr(v);
        },
        TODAY: () => {
          const now = new Date();
          return dateToSerial(now.getFullYear(), now.getMonth() + 1, now.getDate());
        },
        NOW: () => {
          const now = new Date();
          return dateToSerial(now.getFullYear(), now.getMonth() + 1, now.getDate()) +
            (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) / 86400;
        },
        DATE: (args, ev) => {
          const y = Math.trunc(toNum(ev(args[0]))), m = Math.trunc(toNum(ev(args[1]))), d = Math.trunc(toNum(ev(args[2])));
          if (Number.isNaN(y) || Number.isNaN(m) || Number.isNaN(d)) return '#VALUE!';
          return dateToSerial(y, m, d);
        },
        YEAR: (args, ev) => { const s = toSerial(ev(args[0])); return Number.isNaN(s) ? '#VALUE!' : serialToDate(s).getUTCFullYear(); },
        MONTH: (args, ev) => { const s = toSerial(ev(args[0])); return Number.isNaN(s) ? '#VALUE!' : serialToDate(s).getUTCMonth() + 1; },
        DAY: (args, ev) => { const s = toSerial(ev(args[0])); return Number.isNaN(s) ? '#VALUE!' : serialToDate(s).getUTCDate(); },
        WEEKDAY: (args, ev) => {
          const s = toSerial(ev(args[0]));
          if (Number.isNaN(s)) return '#VALUE!';
          const dow = serialToDate(s).getUTCDay(); // 0=Sun..6=Sat
          const t = args[1] ? Math.trunc(toNum(ev(args[1]))) : 1;
          if (t === 2) return dow === 0 ? 7 : dow;
          if (t === 3) return dow === 0 ? 6 : dow - 1;
          return dow + 1;
        },
        DATEDIF: (args, ev) => {
          const s1 = toSerial(ev(args[0])), s2 = toSerial(ev(args[1])), unit = toStr(ev(args[2])).toUpperCase();
          if (Number.isNaN(s1) || Number.isNaN(s2)) return '#VALUE!';
          if (s1 > s2) return '#NUM!';
          const d1 = serialToDate(s1), d2 = serialToDate(s2);
          const y1 = d1.getUTCFullYear(), m1 = d1.getUTCMonth(), day1 = d1.getUTCDate();
          const y2 = d2.getUTCFullYear(), m2 = d2.getUTCMonth(), day2 = d2.getUTCDate();
          if (unit === 'D') return Math.floor(s2 - s1);
          if (unit === 'Y') {
            let y = y2 - y1;
            if (m2 < m1 || (m2 === m1 && day2 < day1)) y--;
            return y;
          }
          if (unit === 'M') {
            let m = (y2 - y1) * 12 + (m2 - m1);
            if (day2 < day1) m--;
            return m;
          }
          if (unit === 'YM') {
            let m = (y2 - y1) * 12 + (m2 - m1);
            if (day2 < day1) m--;
            return m % 12;
          }
          if (unit === 'MD') {
            if (day2 >= day1) return day2 - day1;
            const prevMonthDays = new Date(Date.UTC(y2, m2, 0)).getUTCDate();
            const clampedStart = Math.min(day1, prevMonthDays);
            return (prevMonthDays - clampedStart) + day2;
          }
          if (unit === 'YD') {
            const adj = dateToSerial(y2, m1 + 1, day1);
            return adj <= s2 ? Math.floor(s2 - adj) : Math.floor(s2 - dateToSerial(y2 - 1, m1 + 1, day1));
          }
          return '#NUM!';
        },
        EDATE: (args, ev) => {
          const raw0 = ev(args[0]), raw1 = ev(args[1]);
          if (isErr(raw0)) return raw0;
          if (isErr(raw1)) return raw1;
          const s = toSerial(raw0), m = Math.trunc(toNum(raw1));
          if (Number.isNaN(s) || Number.isNaN(m)) return '#VALUE!';
          const d = serialToDate(s);
          const targetMonthStart = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + m, 1));
          const maxDay = new Date(Date.UTC(targetMonthStart.getUTCFullYear(), targetMonthStart.getUTCMonth() + 1, 0)).getUTCDate();
          const clampedDay = Math.min(d.getUTCDate(), maxDay);
          return dateToSerial(targetMonthStart.getUTCFullYear(), targetMonthStart.getUTCMonth() + 1, clampedDay);
        },
        EOMONTH: (args, ev) => {
          const s = toSerial(ev(args[0])), m = Math.trunc(toNum(ev(args[1])));
          if (Number.isNaN(s) || Number.isNaN(m)) return '#VALUE!';
          const d = serialToDate(s);
          const dt = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + m + 1, 0));
          return dateToSerial(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
        },
        NETWORKDAYS: (args, ev) => {
          const v0 = ev(args[0]), v1 = ev(args[1]);
          if (isErr(v0)) return v0; if (isErr(v1)) return v1;
          const s1 = toSerial(v0), s2 = toSerial(v1);
          if (Number.isNaN(s1) || Number.isNaN(s2)) return '#VALUE!';
          const holidays = new Set();
          if (args[2]) {
            const hv = ev(args[2]);
            const hList = hv && hv.__range ? hv.values : [hv];
            for (const h of hList) {
              if (isErr(h)) return h;
              const hs = toSerial(h);
              if (!Number.isNaN(hs)) holidays.add(Math.floor(hs));
            }
          }
          const sign = s1 <= s2 ? 1 : -1;
          const lo = Math.min(Math.floor(s1), Math.floor(s2)), hi = Math.max(Math.floor(s1), Math.floor(s2));
          let cnt = 0;
          for (let d = lo; d <= hi; d++) {
            const dow = serialToDate(d).getUTCDay();
            if (dow !== 0 && dow !== 6 && !holidays.has(d)) cnt++;
          }
          return cnt * sign;
        },
      };

      function parseLiteralValue(raw) {
        if (raw === null || raw === undefined) return '';
        const s = String(raw);
        if (s === '') return '';
        if (EXCEL_ERRORS.has(s.toUpperCase())) return s.toUpperCase();
        if (/^(?:true|false)$/i.test(s.trim())) return s.trim().toUpperCase() === 'TRUE';
        if (/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s.trim())) return parseFloat(s.trim());
        if (/^-?(?:\d+(?:\.\d+)?|\.\d+)%$/.test(s.trim())) return parseFloat(s.trim()) / 100;
        return s;
      }

      function evaluateWorkbook(wb) {
        const sheetByName = new Map();
        (wb.sheets || []).forEach((sh) => sheetByName.set(sh.name.toLowerCase(), sh));
        const cache = new Map(); // "sheetLower!r,c" -> computed value
        const stateMap = new Map(); // 0=unvisited, 1=visiting, 2=done

        const evalCell = (sheetName, r, c) => {
          const sh = sheetByName.get(String(sheetName || '').toLowerCase());
          if (!sh) return '#REF!';
          const k = sh.name.toLowerCase() + '!' + cellKey(r, c);
          const st = stateMap.get(k) || 0;
          if (st === 1) return '#CYCLE!';
          if (st === 2) return cache.get(k);
          stateMap.set(k, 1);

          const raw = (sh.cells && sh.cells[cellKey(r, c)] !== undefined && sh.cells[cellKey(r, c)] !== null) ? sh.cells[cellKey(r, c)] : '';
          let res;
          if (typeof raw === 'string' && raw.startsWith('=')) {
            try {
              const tokens = tokenizeFormula(raw);
              const ast = parseFormulaToAst(tokens);
              res = evalAst(ast, sh.name);
            } catch (e) {
              res = EXCEL_ERRORS.has(e.message) ? e.message : '#VALUE!';
            }
          } else {
            res = parseLiteralValue(raw);
          }
          cache.set(k, res);
          stateMap.set(k, 2);
          return res;
        };

        const evalAst = (node, curSheet, env) => {
          if (!node || node.type === 'Empty') return '';
          if (node.type === 'Number' || node.type === 'String' || node.type === 'Boolean' || node.type === 'Error') return node.value;
          if (node.type === 'Ident') {
            const lk = String(node.name || '').toLowerCase();
            if (env && Object.prototype.hasOwnProperty.call(env, lk)) return env[lk];
            const nr = wb.namedRanges && wb.namedRanges[lk];
            if (nr && nr.ref) {
              const nrKey = '__nr_' + lk;
              if (env && env[nrKey]) return '#CYCLE!';
              const nextEnv = Object.assign({}, env || {}); nextEnv[nrKey] = true;
              try {
                const nAst = parseFormulaToAst(tokenizeFormula('=' + nr.ref));
                return evalAst(nAst, curSheet, nextEnv);
              } catch (_) { return '#REF!'; }
            }
            return '#NAME?';
          }
          if (node.type === 'CellRef') {
            return evalCell(node.ref.sheet || curSheet, node.ref.row, node.ref.col);
          }
          if (node.type === 'RangeRef') {
            if (node.start.sheet && node.end.sheet && node.start.sheet.toLowerCase() !== node.end.sheet.toLowerCase()) {
              return '#REF!';
            }
            const shName = node.start.sheet || node.end.sheet || curSheet;
            const r1 = Math.min(node.start.row, node.end.row), r2 = Math.max(node.start.row, node.end.row);
            const c1 = Math.min(node.start.col, node.end.col), c2 = Math.max(node.start.col, node.end.col);
            const values = [];
            for (let r = r1; r <= r2; r++) {
              for (let c = c1; c <= c2; c++) values.push(evalCell(shName, r, c));
            }
            return { __range: true, sheet: shName, r1, c1, r2, c2, values, rows: r2 - r1 + 1, cols: c2 - c1 + 1 };
          }
          if (node.type === 'UnaryOp') {
            const v = evalAst(node.arg, curSheet, env);
            if (isErr(v)) return v;
            const n = toNum(v);
            if (Number.isNaN(n)) return '#VALUE!';
            if (node.op === 'u-') return -n;
            if (node.op === 'u+') return +n;
            if (node.op === '%') return n / 100;
          }
          if (node.type === 'BinaryOp') {
            const lv = evalAst(node.left, curSheet, env);
            if (isErr(lv)) return lv;
            const rv = evalAst(node.right, curSheet, env);
            if (isErr(rv)) return rv;
            if (node.op === '&') return toStr(lv) + toStr(rv);
            if (['=', '<>', '<', '<=', '>', '>='].includes(node.op)) {
              let a = lv, b = rv;
              if (a === '' && typeof b === 'number') a = 0;
              else if (b === '' && typeof a === 'number') b = 0;
              if (typeof a === 'string') a = a.toLowerCase();
              if (typeof b === 'string') b = b.toLowerCase();
              if (node.op === '=') return a === b;
              if (node.op === '<>') return a !== b;
              if (node.op === '<') return a < b;
              if (node.op === '<=') return a <= b;
              if (node.op === '>') return a > b;
              if (node.op === '>=') return a >= b;
            }
            const ln = toNum(lv), rn = toNum(rv);
            if (Number.isNaN(ln) || Number.isNaN(rn)) return '#VALUE!';
            if (node.op === '+') return ln + rn;
            if (node.op === '-') return ln - rn;
            if (node.op === '*') return ln * rn;
            if (node.op === '/') return rn === 0 ? '#DIV/0!' : ln / rn;
            if (node.op === '^') { const p = Math.pow(ln, rn); return Number.isFinite(p) ? p : '#NUM!'; }
          }
          if (node.type === 'FuncCall') {
            const fn = FUNCTIONS[node.name] || (window.__sdsV6S10Funcs && window.__sdsV6S10Funcs[node.name]);
            if (!fn) return '#NAME?';
            const fCtx = {
              wb, curSheet, env, evalCell, evalAst, parseCellRef, tokenizeFormula, parseFormulaToAst,
              isErr, toNum, toStr, toBool, flattenValues, matchesCriteria,
              isRowHidden: (shObj, rIdx) => !!(window.__sdsV6S6 && window.__sdsV6S6.isRowHidden && window.__sdsV6S6.isRowHidden(shObj, rIdx)),
            };
            return fn(node.args, (n) => evalAst(n, curSheet, env), fCtx);
          }
          return '#VALUE!';
        };

        const computed = {};
        (wb.sheets || []).forEach((sh) => {
          computed[sh.id] = {};
          Object.keys(sh.cells || {}).forEach((k) => {
            const [r, c] = k.split(',').map(Number);
            computed[sh.id][k] = evalCell(sh.name, r, c);
          });
        });
        return computed;
      }

      // ===== 3. Smart Drag-Fill Series Engine =====
      const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

      function generateFillSequence(seedValues, count, stepDir, axis) {
        const out = [];
        if (!seedValues.length || count <= 0) return out;
        // Formula fill with $A$1 offset rewriting
        if (seedValues.every((v) => typeof v === 'string' && v.startsWith('='))) {
          for (let i = 0; i < count; i++) {
            const baseIdx = i % seedValues.length;
            const mult = Math.floor(i / seedValues.length) + 1;
            const dRow = axis === 'row' ? stepDir * mult * seedValues.length : 0;
            const dCol = axis === 'col' ? stepDir * mult * seedValues.length : 0;
            out.push(rewriteFormulaForOffset(seedValues[baseIdx], dRow, dCol));
          }
          return out;
        }
        // Numeric progression
        const nums = seedValues.map((v) => (v !== '' && Number.isFinite(Number(v)) ? Number(v) : NaN));
        if (nums.every((n) => !Number.isNaN(n))) {
          const step = nums.length >= 2 ? (nums[nums.length - 1] - nums[0]) / (nums.length - 1) : stepDir;
          let cur = nums[nums.length - 1];
          for (let i = 0; i < count; i++) { cur += step; out.push(String(Math.round(cur * 1e10) / 1e10)); }
          return out;
        }
        // ISO date series (YYYY-MM-DD)
        const isoRe = /^(\d{4})-(\d{2})-(\d{2})$/;
        if (seedValues.every((v) => isoRe.test(String(v)))) {
          const sers = seedValues.map((v) => toSerial(v));
          const step = sers.length >= 2 ? Math.round((sers[sers.length - 1] - sers[0]) / (sers.length - 1)) : stepDir;
          let cur = sers[sers.length - 1];
          for (let i = 0; i < count; i++) {
            cur += step;
            const d = serialToDate(cur);
            out.push(d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0'));
          }
          return out;
        }
        // Weekday / Month lists
        for (const list of [MONTHS_SHORT, MONTHS_LONG, DAYS_SHORT, DAYS_LONG]) {
          const idxs = seedValues.map((v) => list.findIndex((x) => x.toLowerCase() === String(v).toLowerCase()));
          if (idxs.every((x) => x >= 0)) {
            const step = idxs.length >= 2 ? Math.round((idxs[idxs.length - 1] - idxs[0]) / (idxs.length - 1)) : stepDir;
            let cur = idxs[idxs.length - 1];
            for (let i = 0; i < count; i++) {
              cur = ((cur + step) % list.length + list.length) % list.length;
              out.push(list[cur]);
            }
            return out;
          }
        }
        // Default: repeat pattern
        for (let i = 0; i < count; i++) out.push(seedValues[i % seedValues.length]);
        return out;
      }

      // ===== 4. IndexedDB Persistence & Workbook Templates =====
      const DB_NAME = 'sds_v6_sheets_db';
      const STORE = 'workbooks';
      let dbPromise = null;

      function openDb() {
        if (dbPromise) return dbPromise;
        dbPromise = new Promise((resolve, reject) => {
          if (typeof indexedDB === 'undefined') { resolve(null); return; }
          const req = indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = () => {
            if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' });
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => { dbPromise = null; reject(req.error); };
        });
        return dbPromise;
      }

      async function dbGetAll() {
        const db = await openDb();
        if (!db) return [];
        return new Promise((res, rej) => {
          const tx = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
          tx.onsuccess = () => res(tx.result || []);
          tx.onerror = () => rej(tx.error);
        });
      }

      async function dbPut(wb) {
        const db = await openDb();
        if (!db) return;
        return new Promise((res, rej) => {
          const tx = db.transaction(STORE, 'readwrite').objectStore(STORE).put(wb);
          tx.onsuccess = () => res();
          tx.onerror = () => rej(tx.error);
        });
      }

      async function dbDelete(id) {
        const db = await openDb();
        if (!db) return;
        return new Promise((res, rej) => {
          const tx = db.transaction(STORE, 'readwrite').objectStore(STORE).delete(id);
          tx.onsuccess = () => res();
          tx.onerror = () => rej(tx.error);
        });
      }

      function makeSheet(name, cells) {
        return {
          id: 'sh_' + Math.random().toString(36).slice(2, 9),
          name: name || 'Sheet1',
          cells: cells || {},
          colWidths: {},
          rowHeights: {},
          freezeRow: false,
          freezeCol: false,
        };
      }

      function makeTemplateWorkbook(name, tpl) {
        const id = 'wb_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
        let sheets;
        if (tpl === 'budget') {
          sheets = [makeSheet('Budget', {
            '0,0': 'Category', '0,1': 'Type', '0,2': 'Planned', '0,3': 'Actual', '0,4': 'Variance', '0,5': 'Status',
            '1,0': 'Housing', '1,1': 'Fixed', '1,2': '18000', '1,3': '18000', '1,4': '=C2-D2', '1,5': '=IF(E2>=0,"On Track","Over")',
            '2,0': 'Groceries', '2,1': 'Variable', '2,2': '8000', '2,3': '7450', '2,4': '=C3-D3', '2,5': '=IF(E3>=0,"On Track","Over")',
            '3,0': 'Transport', '3,1': 'Variable', '3,2': '3000', '3,3': '3400', '3,4': '=C4-D4', '3,5': '=IF(E4>=0,"On Track","Over")',
            '4,0': 'Utilities', '4,1': 'Fixed', '4,2': '2500', '4,3': '2300', '4,4': '=C5-D5', '4,5': '=IF(E5>=0,"On Track","Over")',
            '5,0': 'Total', '5,1': '', '5,2': '=SUM(C2:C5)', '5,3': '=SUM(D2:D5)', '5,4': '=SUM(E2:E5)', '5,5': '=IF(E6>=0,"Surplus","Deficit")',
            '7,0': 'Fixed Total', '7,1': '=SUMIF(B2:B5,"Fixed",D2:D5)',
            '8,0': 'Variable Total', '8,1': '=SUMIF(B2:B5,"Variable",D2:D5)',
          })];
        } else if (tpl === 'grades') {
          sheets = [makeSheet('Scores', {
            '0,0': 'Subject', '0,1': 'Test 1', '0,2': 'Test 2', '0,3': 'Test 3', '0,4': 'Average', '0,5': 'Grade',
            '1,0': 'Physics', '1,1': '88', '1,2': '92', '1,3': '95', '1,4': '=ROUND(AVERAGE(B2:D2),1)', '1,5': '=IFS(E2>=90,"A+",E2>=80,"A",E2>=70,"B",TRUE,"C")',
            '2,0': 'Chemistry', '2,1': '84', '2,2': '79', '2,3': '88', '2,4': '=ROUND(AVERAGE(B3:D3),1)', '2,5': '=IFS(E3>=90,"A+",E3>=80,"A",E3>=70,"B",TRUE,"C")',
            '3,0': 'Maths', '3,1': '91', '3,2': '96', '3,3': '94', '3,4': '=ROUND(AVERAGE(B4:D4),1)', '3,5': '=IFS(E4>=90,"A+",E4>=80,"A",E4>=70,"B",TRUE,"C")',
            '5,0': 'Class Avg', '5,1': '=ROUND(AVERAGE(E2:E4),2)',
            '6,0': 'Highest', '6,1': '=MAX(E2:E4)',
            '7,0': 'A+ Count', '7,1': '=COUNTIF(F2:F4,"A+")',
          })];
        } else {
          sheets = [makeSheet('Sheet1', {})];
        }
        return { id, name: name || 'Untitled Workbook', updatedAt: Date.now(), activeSheetId: sheets[0].id, sheets };
      }

      // ===== 5. Interactive Virtual Grid State & Controller =====
      const S = {
        inited: false,
        workbooks: [],
        activeWbId: null,
        computed: {},
        sel: { r1: 0, c1: 0, r2: 0, c2: 0 },
        editing: false,
        undoStack: [],
        redoStack: [],
        saveTimer: null,
        draggingSel: false,
        draggingFill: false,
        fillTarget: null,
      };

      const activeWb = () => S.workbooks.find((w) => w.id === S.activeWbId) || S.workbooks[0] || null;
      const activeSheet = () => {
        const wb = activeWb();
        if (!wb) return null;
        return wb.sheets.find((sh) => sh.id === wb.activeSheetId) || wb.sheets[0];
      };

      function getColW(sh, c) { return (sh.colWidths && sh.colWidths[c]) || DEFAULT_COL_W; }
      function getRowH(sh, r) {
        if (window.__sdsV6S6 && typeof window.__sdsV6S6.isRowHidden === 'function' && window.__sdsV6S6.isRowHidden(sh, r)) return 0;
        return (sh.rowHeights && sh.rowHeights[r]) || DEFAULT_ROW_H;
      }

      function computeOffsets(sh) {
        const colLeft = new Array(TOTAL_COLS + 1);
        colLeft[0] = HDR_W;
        for (let c = 0; c < TOTAL_COLS; c++) colLeft[c + 1] = colLeft[c] + getColW(sh, c);
        const rowTop = new Array(TOTAL_ROWS + 1);
        rowTop[0] = HDR_H;
        for (let r = 0; r < TOTAL_ROWS; r++) rowTop[r + 1] = rowTop[r] + getRowH(sh, r);
        return { colLeft, rowTop };
      }

      function pushUndoSnapshot() {
        const wb = activeWb();
        if (!wb) return;
        S.undoStack.push(JSON.stringify(wb));
        if (S.undoStack.length > 100) S.undoStack.shift();
        S.redoStack = [];
      }

      function scheduleSave() {
        if (window.__sdsFreshResetting) return;
        const wb = activeWb();
        if (!wb) return;
        wb.updatedAt = Date.now();
        clearTimeout(S.saveTimer);
        S.saveTimer = setTimeout(() => { if (!window.__sdsFreshResetting) dbPut(wb).catch(() => {}); }, 250);
      }

      function recalcAndRender() {
        const wb = activeWb();
        if (!wb) return;
        S.computed = evaluateWorkbook(wb);
        renderVirtualGrid();
        syncFormulaBar();
        updateStatusAggregator();
        if (window.__sdsV6S10 && typeof window.__sdsV6S10.renderWatchWindow === 'function') {
          const wp = byId('s10WatchPanel');
          if (wp && !wp.classList.contains('hidden')) window.__sdsV6S10.renderWatchWindow();
        }
      }

      function formatDisplayVal(v) {
        if (v === null || v === undefined || v === '') return '';
        if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
        if (typeof v === 'number') {
          if (!Number.isFinite(v)) return '#NUM!';
          return Math.abs(v) >= 1e12 || (v !== 0 && Math.abs(v) < 1e-6) ? v.toExponential(4) : String(Math.round(v * 1e10) / 1e10);
        }
        return String(v);
      }

      function renderVirtualGrid() {
        const scroller = byId('s5GridScroll'), sizer = byId('s5GridSizer');
        const colLayer = byId('s5ColHeaders'), rowLayer = byId('s5RowHeaders'), cellLayer = byId('s5CellLayer');
        const sh = activeSheet();
        if (!scroller || !sizer || !sh) return;

        const { colLeft, rowTop } = computeOffsets(sh);
        sizer.style.width = colLeft[TOTAL_COLS] + 'px';
        sizer.style.height = rowTop[TOTAL_ROWS] + 'px';

        const scrollTop = scroller.scrollTop, scrollLeft = scroller.scrollLeft;
        const viewH = scroller.clientHeight || 500, viewW = scroller.clientWidth || 900;

        // Binary search visible row/col ranges with small overscan
        const findIdx = (arr, px) => {
          let lo = 0, hi = arr.length - 2;
          while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (arr[mid + 1] <= px) lo = mid + 1; else hi = mid;
          }
          return lo;
        };
        const rStart = Math.max(0, findIdx(rowTop, scrollTop + HDR_H) - 2);
        const rEnd = Math.min(TOTAL_ROWS - 1, findIdx(rowTop, scrollTop + viewH) + 3);
        const cStart = Math.max(0, findIdx(colLeft, scrollLeft + HDR_W) - 1);
        const cEnd = Math.min(TOTAL_COLS - 1, findIdx(colLeft, scrollLeft + viewW) + 2);

        const selR1 = Math.min(S.sel.r1, S.sel.r2), selR2 = Math.max(S.sel.r1, S.sel.r2);
        const selC1 = Math.min(S.sel.c1, S.sel.c2), selC2 = Math.max(S.sel.c1, S.sel.c2);

        const visCols = [];
        if (sh.freezeCol && cStart > 0) visCols.push(0);
        for (let c = cStart; c <= cEnd; c++) visCols.push(c);
        const visRows = [];
        if (sh.freezeRow && rStart > 0) visRows.push(0);
        for (let r = rStart; r <= rEnd; r++) visRows.push(r);

        // Render column headers
        const colFrag = document.createDocumentFragment();
        visCols.forEach((c) => {
          const el = document.createElement('div');
          const frozen = sh.freezeCol && c === 0;
          el.className = 's5-col-hdr' + (c >= selC1 && c <= selC2 ? ' is-sel' : '');
          el.style.left = (frozen ? scrollLeft + HDR_W : colLeft[c]) + 'px';
          el.style.top = scrollTop + 'px';
          el.style.width = getColW(sh, c) + 'px';
          if (frozen) el.style.zIndex = '24';
          el.textContent = colIndexToLabel(c);
          el.dataset.col = String(c);
          const rz = document.createElement('div');
          rz.className = 's5-col-resizer'; rz.dataset.resizeCol = String(c);
          el.appendChild(rz);
          colFrag.appendChild(el);
        });
        colLayer.innerHTML = ''; colLayer.appendChild(colFrag);

        // Render row headers
        const rowFrag = document.createDocumentFragment();
        visRows.forEach((r) => {
          const rh = getRowH(sh, r);
          if (rh === 0) return;
          const el = document.createElement('div');
          const frozen = sh.freezeRow && r === 0;
          el.className = 's5-row-hdr' + (r >= selR1 && r <= selR2 ? ' is-sel' : '');
          el.style.top = (frozen ? scrollTop + HDR_H : rowTop[r]) + 'px';
          el.style.left = scrollLeft + 'px';
          el.style.height = rh + 'px';
          if (frozen) el.style.zIndex = '24';
          el.textContent = String(r + 1);
          el.dataset.row = String(r);
          const rz = document.createElement('div');
          rz.className = 's5-row-resizer'; rz.dataset.resizeRow = String(r);
          el.appendChild(rz);
          rowFrag.appendChild(el);
        });
        rowLayer.innerHTML = ''; rowLayer.appendChild(rowFrag);

        // Render visible cells (~200-400 DOM nodes)
        const comp = S.computed[sh.id] || {};
        const cellFrag = document.createDocumentFragment();
        visRows.forEach((r) => {
          const hPx = getRowH(sh, r);
          if (hPx === 0) return;
          const fzR = sh.freezeRow && r === 0;
          const topPx = fzR ? scrollTop + HDR_H : rowTop[r];
          visCols.forEach((c) => {
            const fzC = sh.freezeCol && c === 0;
            const leftPx = fzC ? scrollLeft + HDR_W : colLeft[c];
            const wPx = getColW(sh, c);
            const k = cellKey(r, c);
            const val = comp[k];
            const el = document.createElement('div');
            const err = isErr(val);
            el.className = 's5-cell' + (typeof val === 'number' ? ' is-num' : '') + (err ? ' is-err' : '') + ((fzR || fzC) ? ' is-frozen' : '');
            el.style.left = leftPx + 'px';
            el.style.top = topPx + 'px';
            el.style.width = wPx + 'px';
            el.style.height = hPx + 'px';
            el.dataset.r = String(r);
            el.dataset.c = String(c);
            el.textContent = formatDisplayVal(val);
            if (window.__sdsV6S6 && typeof window.__sdsV6S6.decorateCell === 'function') {
              window.__sdsV6S6.decorateCell(el, sh, r, c, val, colLeft, rowTop, getColW, getRowH);
            }
            if (err) {
              el.title = val + ': ' + (ERR_HINTS[val] || 'Formula error');
              const tri = document.createElement('span');
              tri.className = 's5-err-tri';
              el.appendChild(tri);
            }
            cellFrag.appendChild(el);
          });
        });
        cellLayer.innerHTML = ''; cellLayer.appendChild(cellFrag);

        // Update selection overlay (frozen-pane aware)
        const cellX = (c) => (sh.freezeCol && c === 0) ? scrollLeft + HDR_W : colLeft[c];
        const cellY = (r) => (sh.freezeRow && r === 0) ? scrollTop + HDR_H : rowTop[r];
        const ov = byId('s5SelOverlay');
        if (ov) {
          ov.classList.remove('hidden');
          const x1 = cellX(selC1), y1 = cellY(selR1);
          const w = (selC1 === selC2) ? getColW(sh, selC1) : Math.max(getColW(sh, selC1), colLeft[selC2 + 1] - x1);
          const h = (selR1 === selR2) ? getRowH(sh, selR1) : Math.max(getRowH(sh, selR1), rowTop[selR2 + 1] - y1);
          ov.style.left = x1 + 'px';
          ov.style.top = y1 + 'px';
          ov.style.width = w + 'px';
          ov.style.height = h + 'px';
        }
        renderFormulaRefHighlights(colLeft, rowTop);
      }

      const REF_COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];
      function renderFormulaRefHighlights(colLeft, rowTop) {
        const layer = byId('s5RefHighlightLayer');
        const input = byId('s5FormulaInput');
        const scroller = byId('s5GridScroll'), sh = activeSheet();
        if (!layer || !input || !sh) return;
        layer.innerHTML = '';
        const val = input.value || '';
        if (!val.startsWith('=') || (document.activeElement !== input && !S.editing)) return;
        const scrollTop = scroller ? scroller.scrollTop : 0;
        const scrollLeft = scroller ? scroller.scrollLeft : 0;
        const re = /\$?[A-Za-z]+\$?\d+(?::\$?[A-Za-z]+\$?\d+)?/g;
        let m, idx = 0;
        while ((m = re.exec(val)) !== null) {
          const parts = m[0].split(':');
          const a = parseCellRef(parts[0]), b = parts[1] ? parseCellRef(parts[1]) : a;
          if (!a || !b || a.row >= TOTAL_ROWS || b.row >= TOTAL_ROWS || a.col >= TOTAL_COLS || b.col >= TOTAL_COLS) continue;
          const r1 = Math.min(a.row, b.row), r2 = Math.max(a.row, b.row);
          const c1 = Math.min(a.col, b.col), c2 = Math.max(a.col, b.col);
          const x1 = (sh.freezeCol && c1 === 0) ? scrollLeft + HDR_W : colLeft[c1];
          const y1 = (sh.freezeRow && r1 === 0) ? scrollTop + HDR_H : rowTop[r1];
          const box = document.createElement('div');
          const col = REF_COLORS[idx++ % REF_COLORS.length];
          box.className = 's5-ref-box';
          box.style.borderColor = col;
          box.style.background = col + '18';
          box.style.left = x1 + 'px';
          box.style.top = y1 + 'px';
          box.style.width = ((c1 === c2) ? getColW(sh, c1) : Math.max(getColW(sh, c1), colLeft[c2 + 1] - x1)) + 'px';
          box.style.height = ((r1 === r2) ? getRowH(sh, r1) : Math.max(getRowH(sh, r1), rowTop[r2 + 1] - y1)) + 'px';
          layer.appendChild(box);
        }
      }

      function syncFormulaBar() {
        const sh = activeSheet();
        if (!sh) return;
        const nb = byId('s5NameBox'), fi = byId('s5FormulaInput'), hint = byId('s5FormulaHint');
        const k = cellKey(S.sel.r1, S.sel.c1);
        if (nb) nb.value = colIndexToLabel(S.sel.c1) + (S.sel.r1 + 1);
        if (fi && document.activeElement !== fi) fi.value = sh.cells[k] || '';
        const val = (S.computed[sh.id] || {})[k];
        if (hint) {
          if (isErr(val)) {
            hint.textContent = val + ' — ' + (ERR_HINTS[val] || 'Formula error');
            hint.classList.remove('hidden');
          } else {
            hint.classList.add('hidden');
          }
        }
        if (byId('s5FreezeRowBtn')) byId('s5FreezeRowBtn').classList.toggle('is-active', Boolean(sh.freezeRow));
        if (byId('s5FreezeColBtn')) byId('s5FreezeColBtn').classList.toggle('is-active', Boolean(sh.freezeCol));
      }

      function updateStatusAggregator() {
        const el = byId('s5StatusAgg'), sh = activeSheet();
        if (!el || !sh) return;
        const r1 = Math.min(S.sel.r1, S.sel.r2), r2 = Math.max(S.sel.r1, S.sel.r2);
        const c1 = Math.min(S.sel.c1, S.sel.c2), c2 = Math.max(S.sel.c1, S.sel.c2);
        const cellsCount = (r2 - r1 + 1) * (c2 - c1 + 1);
        if (cellsCount <= 1) {
          el.textContent = 'Ready • ' + TOTAL_ROWS.toLocaleString() + ' × ' + TOTAL_COLS + ' virtual grid';
          return;
        }
        const comp = S.computed[sh.id] || {};
        let sum = 0, numCnt = 0, nonEmpty = 0, min = Infinity, max = -Infinity;
        for (let r = r1; r <= r2 && r - r1 < 500; r++) {
          for (let c = c1; c <= c2; c++) {
            const v = comp[cellKey(r, c)];
            if (v !== undefined && v !== '') nonEmpty++;
            if (typeof v === 'number' && Number.isFinite(v)) {
              sum += v; numCnt++;
              if (v < min) min = v;
              if (v > max) max = v;
            }
          }
        }
        if (numCnt > 0) {
          const fmt = (n) => String(Math.round(n * 1e4) / 1e4);
          el.textContent = `Sum: ${fmt(sum)}  |  Avg: ${fmt(sum / numCnt)}  |  Count: ${nonEmpty}  |  Min: ${fmt(min)}  |  Max: ${fmt(max)}`;
        } else {
          el.textContent = `Count: ${nonEmpty} (${cellsCount} cells selected)`;
        }
      }

      function setCellValue(r, c, rawVal, skipUndo) {
        const sh = activeSheet();
        if (!sh) return;
        if (window.__sdsV6S11 && typeof window.__sdsV6S11.isCellEditBlocked === 'function' && window.__sdsV6S11.isCellEditBlocked(sh, r, c)) return;
        if (!skipUndo) pushUndoSnapshot();
        const k = cellKey(r, c);
        if (rawVal === '' || rawVal === null || rawVal === undefined) delete sh.cells[k];
        else sh.cells[k] = String(rawVal);
        scheduleSave();
        recalcAndRender();
      }

      function ensureCellVisible(r, c) {
        const scroller = byId('s5GridScroll'), sh = activeSheet();
        if (!scroller || !sh) return;
        const { colLeft, rowTop } = computeOffsets(sh);
        const top = rowTop[r] - HDR_H, bottom = rowTop[r + 1];
        const left = colLeft[c] - HDR_W, right = colLeft[c + 1];
        if (top < scroller.scrollTop) scroller.scrollTop = Math.max(0, top);
        else if (bottom > scroller.scrollTop + scroller.clientHeight) scroller.scrollTop = bottom - scroller.clientHeight + 8;
        if (left < scroller.scrollLeft) scroller.scrollLeft = Math.max(0, left);
        else if (right > scroller.scrollLeft + scroller.clientWidth) scroller.scrollLeft = right - scroller.clientWidth + 8;
      }

      function moveSelection(r, c, extend) {
        const nr = Math.max(0, Math.min(TOTAL_ROWS - 1, r));
        const nc = Math.max(0, Math.min(TOTAL_COLS - 1, c));
        if (extend) { S.sel.r2 = nr; S.sel.c2 = nc; }
        else { S.sel = { r1: nr, c1: nc, r2: nr, c2: nc }; }
        ensureCellVisible(nr, nc);
        renderVirtualGrid();
        syncFormulaBar();
        updateStatusAggregator();
      }

      function openInlineEditor(initialChar) {
        const ed = byId('s5InlineEditor'), sh = activeSheet(), scroller = byId('s5GridScroll');
        if (!ed || !sh) return;
        const { colLeft, rowTop } = computeOffsets(sh);
        S.editing = true;
        ed.classList.remove('hidden');
        ed.style.left = ((sh.freezeCol && S.sel.c1 === 0 && scroller) ? scroller.scrollLeft + HDR_W : colLeft[S.sel.c1]) + 'px';
        ed.style.top = ((sh.freezeRow && S.sel.r1 === 0 && scroller) ? scroller.scrollTop + HDR_H : rowTop[S.sel.r1]) + 'px';
        ed.style.minWidth = getColW(sh, S.sel.c1) + 'px';
        ed.style.height = Math.max(getRowH(sh, S.sel.r1), 28) + 'px';
        const isTouchDev = (typeof window !== 'undefined') && ((window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (navigator && navigator.maxTouchPoints > 0));
        if (isTouchDev) ed.style.fontSize = '16px';
        ed.value = initialChar !== undefined ? initialChar : (sh.cells[cellKey(S.sel.r1, S.sel.c1)] || '');
        if (byId('s5FormulaInput')) byId('s5FormulaInput').value = ed.value;
        ed.focus();
        try { ed.setSelectionRange(ed.value.length, ed.value.length); } catch (_) {}
      }

      function commitInlineEditor(moveDr, moveDc) {
        const ed = byId('s5InlineEditor');
        if (!S.editing || !ed) return;
        const val = ed.value;
        S.editing = false;
        ed.classList.add('hidden');
        setCellValue(S.sel.r1, S.sel.c1, val);
        if (moveDr || moveDc) moveSelection(S.sel.r1 + moveDr, S.sel.c1 + moveDc, false);
        byId('s5GridScroll')?.focus();
      }

      function cancelInlineEditor() {
        const ed = byId('s5InlineEditor');
        S.editing = false;
        if (ed) ed.classList.add('hidden');
        syncFormulaBar();
        byId('s5GridScroll')?.focus();
      }

      // Row / Column insert & delete with formula ref shifting across all sheets
      function modifyGridAxis(axis, index, delta) {
        const wb = activeWb(), sh = activeSheet();
        if (!wb || !sh) return;
        if (window.__sdsV6S11?.isRangeEditBlocked?.(sh, axis === 'row' ? index : 0, axis === 'col' ? index : 0, axis === 'row' ? index : TOTAL_ROWS - 1, axis === 'col' ? index : TOTAL_COLS - 1)) return;
        pushUndoSnapshot();
        const nextCells = {};
        Object.keys(sh.cells).forEach((k) => {
          const [r, c] = k.split(',').map(Number);
          const pos = axis === 'row' ? r : c;
          if (delta < 0 && pos === index) return;
          const nr = (axis === 'row' && pos >= index) ? r + delta : r;
          const nc = (axis === 'col' && pos >= index) ? c + delta : c;
          if (nr >= 0 && nr < TOTAL_ROWS && nc >= 0 && nc < TOTAL_COLS) {
            nextCells[cellKey(nr, nc)] = sh.cells[k];
          }
        });
        sh.cells = nextCells;
        const shiftDimMap = (dimMap, maxLen) => {
          const next = {};
          Object.keys(dimMap || {}).forEach((idxStr) => {
            const pos = Number(idxStr);
            if (delta < 0 && pos === index) return;
            const npos = pos >= index ? pos + delta : pos;
            if (npos >= 0 && npos < maxLen) next[npos] = dimMap[idxStr];
          });
          return next;
        };
        if (axis === 'col') sh.colWidths = shiftDimMap(sh.colWidths, TOTAL_COLS);
        else sh.rowHeights = shiftDimMap(sh.rowHeights, TOTAL_ROWS);
        const shiftCellMap = (map) => {
          if (!map) return map;
          const next = {};
          Object.keys(map).forEach((k) => {
            const [r, c] = k.split(',').map(Number);
            const pos = axis === 'row' ? r : c;
            if (delta < 0 && pos === index) return;
            const nr = (axis === 'row' && pos >= index) ? r + delta : r;
            const nc = (axis === 'col' && pos >= index) ? c + delta : c;
            if (nr >= 0 && nr < TOTAL_ROWS && nc >= 0 && nc < TOTAL_COLS) next[cellKey(nr, nc)] = map[k];
          });
          return next;
        };
        if (sh.styles) sh.styles = shiftCellMap(sh.styles);
        if (sh.formats) sh.formats = shiftCellMap(sh.formats);
        if (sh.notes) sh.notes = shiftCellMap(sh.notes);
        if (sh.validations) sh.validations = shiftCellMap(sh.validations);
        if (sh.protection) {
          if (sh.protection.unlocked) sh.protection.unlocked = shiftCellMap(sh.protection.unlocked);
          if (sh.protection.lockedOnly) sh.protection.lockedOnly = shiftCellMap(sh.protection.lockedOnly);
        }
        if (Array.isArray(sh.condRules)) {
          sh.condRules.forEach((rule) => {
            const k1 = axis === 'row' ? 'r1' : 'c1', k2 = axis === 'row' ? 'r2' : 'c2';
            if (typeof rule[k1] === 'number' && typeof rule[k2] === 'number') {
              if (delta > 0) { if (rule[k1] >= index) rule[k1] += delta; if (rule[k2] >= index) rule[k2] += delta; }
              else if (delta < 0) { if (index < rule[k1]) { rule[k1] += delta; rule[k2] += delta; } else if (index >= rule[k1] && index <= rule[k2]) { rule[k2] = Math.max(rule[k1], rule[k2] + delta); } }
            }
          });
        }
        if (Array.isArray(sh.merges) && sh.merges.length) {
          const nextMerges = [];
          sh.merges.forEach((m) => {
            const k1 = axis === 'row' ? 'r1' : 'c1', k2 = axis === 'row' ? 'r2' : 'c2';
            let a = m[k1], b = m[k2];
            if (delta > 0) {
              if (a >= index) a += delta;
              if (b >= index) b += delta;
            } else if (delta < 0) {
              if (a === index && b === index) return;
              if (index < a) { a += delta; b += delta; }
              else if (index >= a && index <= b) { b += delta; }
            }
            const nm = Object.assign({}, m);
            nm[k1] = a; nm[k2] = b;
            if (nm.r2 > nm.r1 || nm.c2 > nm.c1) nextMerges.push(nm);
          });
          sh.merges = nextMerges;
        }
        if (axis === 'col' && sh.filters && sh.filters.rules) {
          sh.filters.rules = shiftDimMap(sh.filters.rules, TOTAL_COLS);
        }
        wb.sheets.forEach((other) => {
          Object.keys(other.cells).forEach((k) => {
            if (typeof other.cells[k] === 'string' && other.cells[k].startsWith('=')) {
              other.cells[k] = shiftFormulaOnInsertDelete(other.cells[k], sh.name, other.name, axis, index, delta);
            }
          });
        });
        scheduleSave();
        recalcAndRender();
      }

      function fillDirection(dir) {
        const sh = activeSheet();
        if (!sh) return;
        const r1 = Math.min(S.sel.r1, S.sel.r2), r2 = Math.max(S.sel.r1, S.sel.r2);
        const c1 = Math.min(S.sel.c1, S.sel.c2), c2 = Math.max(S.sel.c1, S.sel.c2);
        if (window.__sdsV6S11?.isRangeEditBlocked?.(sh, r1, c1, r2, c2)) return;
        pushUndoSnapshot();
        if (dir === 'down') {
          const srcR = r1 === r2 && r1 > 0 ? r1 - 1 : r1;
          const startR = r1 === r2 && r1 > 0 ? r1 : r1 + 1;
          for (let c = c1; c <= c2; c++) {
            const raw = sh.cells[cellKey(srcR, c)] || '';
            for (let r = startR; r <= r2; r++) {
              const nv = raw.startsWith('=') ? rewriteFormulaForOffset(raw, r - srcR, 0) : raw;
              if (nv === '') delete sh.cells[cellKey(r, c)]; else sh.cells[cellKey(r, c)] = nv;
            }
          }
        } else {
          const srcC = c1 === c2 && c1 > 0 ? c1 - 1 : c1;
          const startC = c1 === c2 && c1 > 0 ? c1 : c1 + 1;
          for (let r = r1; r <= r2; r++) {
            const raw = sh.cells[cellKey(r, srcC)] || '';
            for (let c = startC; c <= c2; c++) {
              const nv = raw.startsWith('=') ? rewriteFormulaForOffset(raw, 0, c - srcC) : raw;
              if (nv === '') delete sh.cells[cellKey(r, c)]; else sh.cells[cellKey(r, c)] = nv;
            }
          }
        }
        scheduleSave();
        recalcAndRender();
      }

      function runAutoSum() {
        const sh = activeSheet();
        if (!sh) return;
        const r = S.sel.r1, c = S.sel.c1;
        const comp = S.computed[sh.id] || {};
        // Look upward for contiguous numbers
        let up = r - 1;
        while (up >= 0 && typeof comp[cellKey(up, c)] === 'number') up--;
        if (up < r - 1) {
          const colLbl = colIndexToLabel(c);
          setCellValue(r, c, `=SUM(${colLbl}${up + 2}:${colLbl}${r})`);
          return;
        }
        // Else look leftward
        let left = c - 1;
        while (left >= 0 && typeof comp[cellKey(r, left)] === 'number') left--;
        if (left < c - 1) {
          setCellValue(r, c, `=SUM(${colIndexToLabel(left + 1)}${r + 1}:${colIndexToLabel(c - 1)}${r + 1})`);
          return;
        }
        setCellValue(r, c, '=SUM()');
      }

      function renderWorkbookControls() {
        const sel = byId('s5WbSelect'), wb = activeWb();
        if (sel) {
          sel.innerHTML = '';
          S.workbooks.forEach((w) => {
            const opt = document.createElement('option');
            opt.value = w.id; opt.textContent = w.name;
            if (wb && w.id === wb.id) opt.selected = true;
            sel.appendChild(opt);
          });
        }
        const tabs = byId('s5SheetTabs');
        if (tabs && wb) {
          tabs.innerHTML = '';
          wb.sheets.forEach((sh) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 's5-sheet-tab' + (sh.id === wb.activeSheetId ? ' is-active' : '');
            btn.textContent = sh.name;
            btn.onclick = () => { if (S.editing) commitInlineEditor(false); byId('s6DropdownOverlay')?.classList.add('hidden'); wb.activeSheetId = sh.id; S.sel = { r1: 0, c1: 0, r2: 0, c2: 0 }; renderWorkbookControls(); recalcAndRender(); };
            tabs.appendChild(btn);
          });
        }
      }

      async function initSheetOnce() {
        if (S.inited) { renderVirtualGrid(); return; }
        S.inited = true;
        try { S.workbooks = await dbGetAll(); } catch (_) { S.workbooks = []; }
        if (!S.workbooks.length) {
          const wb = makeTemplateWorkbook('My Workbook', 'blank');
          S.workbooks = [wb];
          dbPut(wb).catch(() => {});
        }
        S.workbooks.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        S.activeWbId = S.workbooks[0].id;
        renderWorkbookControls();
        recalcAndRender();
      }

      // ===== 6. Wire UI Events =====
      const bind = (id, fn) => { const el = byId(id); if (el) el.addEventListener('click', fn); };
      bind('s5ModeSheetBtn', () => window.__sdsV6S3?.setWorkspaceMode('sheet'));

      if (byId('s5WbSelect')) byId('s5WbSelect').addEventListener('change', (e) => {
        if (S.editing) commitInlineEditor(false);
        byId('s6DropdownOverlay')?.classList.add('hidden');
        S.activeWbId = e.target.value; S.undoStack = []; S.redoStack = [];
        S.sel = { r1: 0, c1: 0, r2: 0, c2: 0 };
        renderWorkbookControls(); recalcAndRender();
      });
      bind('s5NewWbBtn', () => byId('s5NewWbModal')?.classList.remove('hidden'));
      bind('s5NewWbCloseBtn', () => byId('s5NewWbModal')?.classList.add('hidden'));
      document.querySelectorAll('.s5-tpl-btn').forEach((b) => {
        b.addEventListener('click', () => {
          const name = (byId('s5NewWbNameInput')?.value || '').trim() || 'Untitled Workbook';
          const wb = makeTemplateWorkbook(name, b.dataset.s5Tpl);
          S.workbooks.unshift(wb); S.activeWbId = wb.id; S.undoStack = []; S.redoStack = [];
          dbPut(wb).catch(() => {});
          byId('s5NewWbModal')?.classList.add('hidden');
          renderWorkbookControls(); recalcAndRender();
        });
      });
      bind('s5RenameWbBtn', async () => {
        const wb = activeWb(); if (!wb) return;
        const n = await window.__sdsDialog.prompt('Rename workbook:', wb.name);
        if (n && n.trim()) { wb.name = n.trim(); scheduleSave(); renderWorkbookControls(); }
      });
      bind('s5DupWbBtn', () => {
        const wb = activeWb(); if (!wb) return;
        const copy = JSON.parse(JSON.stringify(wb));
        copy.id = 'wb_' + Date.now(); copy.name = wb.name + ' (Copy)';
        S.workbooks.unshift(copy); S.activeWbId = copy.id;
        S.undoStack = []; S.redoStack = [];
        dbPut(copy).catch(() => {}); renderWorkbookControls(); recalcAndRender();
      });
      bind('s5DelWbBtn', async () => {
        const wb = activeWb(); if (!wb || S.workbooks.length <= 1) return;
        if (!(await window.__sdsDialog.confirm('Delete workbook "' + wb.name + '"?', 'Delete'))) return;
        S.workbooks = S.workbooks.filter((w) => w.id !== wb.id);
        dbDelete(wb.id).catch(() => {});
        S.activeWbId = S.workbooks[0].id;
        S.undoStack = []; S.redoStack = [];
        renderWorkbookControls(); recalcAndRender();
      });

      bind('s5UndoBtn', () => {
        if (!S.undoStack.length) return;
        let prev;
        try { prev = JSON.parse(S.undoStack.pop()); } catch (_) { return; }
        const wb = activeWb(); if (wb) S.redoStack.push(JSON.stringify(wb));
        const idx = S.workbooks.findIndex((w) => w.id === prev.id);
        if (idx >= 0) S.workbooks[idx] = prev;
        scheduleSave(); renderWorkbookControls(); recalcAndRender();
      });
      bind('s5RedoBtn', () => {
        if (!S.redoStack.length) return;
        let next;
        try { next = JSON.parse(S.redoStack.pop()); } catch (_) { return; }
        const wb = activeWb(); if (wb) S.undoStack.push(JSON.stringify(wb));
        const idx = S.workbooks.findIndex((w) => w.id === next.id);
        if (idx >= 0) S.workbooks[idx] = next;
        scheduleSave(); renderWorkbookControls(); recalcAndRender();
      });

      bind('s5RowAboveBtn', () => modifyGridAxis('row', Math.min(S.sel.r1, S.sel.r2), 1));
      bind('s5RowBelowBtn', () => modifyGridAxis('row', Math.max(S.sel.r1, S.sel.r2) + 1, 1));
      bind('s5RowDelBtn', () => modifyGridAxis('row', Math.min(S.sel.r1, S.sel.r2), -1));
      bind('s5ColLeftBtn', () => modifyGridAxis('col', Math.min(S.sel.c1, S.sel.c2), 1));
      bind('s5ColRightBtn', () => modifyGridAxis('col', Math.max(S.sel.c1, S.sel.c2) + 1, 1));
      bind('s5ColDelBtn', () => modifyGridAxis('col', Math.min(S.sel.c1, S.sel.c2), -1));
      bind('s5AutoSumBtn', runAutoSum);
      bind('s5FillDownBtn', () => fillDirection('down'));
      bind('s5FillRightBtn', () => fillDirection('right'));
      bind('s5FreezeRowBtn', () => { const sh = activeSheet(); if (sh) { sh.freezeRow = !sh.freezeRow; scheduleSave(); recalcAndRender(); } });
      bind('s5FreezeColBtn', () => { const sh = activeSheet(); if (sh) { sh.freezeCol = !sh.freezeCol; scheduleSave(); recalcAndRender(); } });
      bind('s5NumpadToggleBtn', () => {
        const np = byId('s5NumpadDrawer');
        if (np) { np.classList.toggle('hidden'); byId('s5NumpadToggleBtn')?.classList.toggle('is-active', !np.classList.contains('hidden')); }
      });
      bind('s5RecalcBtn', recalcAndRender);

      bind('s5AddSheetBtn', () => {
        const wb = activeWb(); if (!wb) return;
        pushUndoSnapshot();
        const sh = makeSheet('Sheet' + (wb.sheets.length + 1), {});
        wb.sheets.push(sh); wb.activeSheetId = sh.id;
        scheduleSave(); renderWorkbookControls(); recalcAndRender();
      });
      bind('s5RenSheetBtn', async () => {
        const wb = activeWb(), sh = activeSheet(); if (!wb || !sh) return;
        const n = await window.__sdsDialog.prompt('Rename sheet:', sh.name);
        if (n && n.trim() && n.trim() !== sh.name) {
          pushUndoSnapshot();
          const oldName = sh.name;
          sh.name = n.trim();
          renameSheetInFormulas(wb, oldName, sh.name);
          scheduleSave(); renderWorkbookControls(); recalcAndRender();
        }
      });
      bind('s5DupSheetBtn', () => {
        const wb = activeWb(), sh = activeSheet(); if (!wb || !sh) return;
        pushUndoSnapshot();
        const cp = JSON.parse(JSON.stringify(sh));
        cp.id = 'sh_' + Math.random().toString(36).slice(2, 9); cp.name = sh.name + ' Copy';
        wb.sheets.push(cp); wb.activeSheetId = cp.id;
        scheduleSave(); renderWorkbookControls(); recalcAndRender();
      });
      bind('s5DelSheetBtn', async () => {
        const wb = activeWb(), sh = activeSheet(); if (!wb || !sh || wb.sheets.length <= 1) return;
        if (!(await window.__sdsDialog.confirm('Delete sheet "' + sh.name + '"?', 'Delete'))) return;
        if (S.editing) commitInlineEditor(false);
        byId('s6DropdownOverlay')?.classList.add('hidden');
        pushUndoSnapshot();
        wb.sheets = wb.sheets.filter((x) => x.id !== sh.id);
        wb.activeSheetId = wb.sheets[0].id;
        scheduleSave(); renderWorkbookControls(); recalcAndRender();
      });

      // Name box jump & Formula bar
      if (byId('s5NameBox')) byId('s5NameBox').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          let ref = parseCellRef(e.target.value);
          if (!ref) {
            const wb = activeWb();
            const nr = wb && wb.namedRanges && wb.namedRanges[String(e.target.value || '').trim().toLowerCase()];
            if (nr && nr.ref) ref = parseCellRef(String(nr.ref).split(':')[0].trim());
          }
          if (ref && ref.row < TOTAL_ROWS && ref.col < TOTAL_COLS) moveSelection(ref.row, ref.col, false);
          byId('s5GridScroll')?.focus();
        }
      });
      if (byId('s5FormulaInput')) {
        const fi = byId('s5FormulaInput');
        fi.addEventListener('focus', () => {
          if (S.editing) {
            const ed = byId('s5InlineEditor');
            S.editing = false;
            if (ed) ed.classList.add('hidden');
          }
        });
        fi.addEventListener('input', () => {
          const sh = activeSheet(); if (!sh) return;
          const { colLeft, rowTop } = computeOffsets(sh);
          renderFormulaRefHighlights(colLeft, rowTop);
        });
        fi.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            setCellValue(S.sel.r1, S.sel.c1, fi.value);
            moveSelection(S.sel.r1 + 1, S.sel.c1, false);
            byId('s5GridScroll')?.focus();
          } else if (e.key === 'Escape') {
            syncFormulaBar(); byId('s5GridScroll')?.focus();
          }
        });
      }

      // Inline Editor
      if (byId('s5InlineEditor')) {
        const ed = byId('s5InlineEditor');
        ed.addEventListener('input', () => {
          if (byId('s5FormulaInput')) byId('s5FormulaInput').value = ed.value;
          const sh = activeSheet(); if (sh) { const { colLeft, rowTop } = computeOffsets(sh); renderFormulaRefHighlights(colLeft, rowTop); }
        });
        ed.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); commitInlineEditor(e.shiftKey ? -1 : 1, 0); }
          else if (e.key === 'Tab') { e.preventDefault(); commitInlineEditor(0, e.shiftKey ? -1 : 1); }
          else if (e.key === 'Escape') { e.preventDefault(); cancelInlineEditor(); }
        });
        ed.addEventListener('blur', () => { if (S.editing) commitInlineEditor(0, 0); });
      }

      // Tablet Numpad
      document.querySelectorAll('#s5NumpadDrawer [data-np]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.np, fi = byId('s5FormulaInput'), ed = byId('s5InlineEditor');
          if (!fi) return;
          if (k === 'ENTER') {
            if (S.editing && ed) { ed.value = fi.value; commitInlineEditor(1, 0); }
            else { setCellValue(S.sel.r1, S.sel.c1, fi.value); moveSelection(S.sel.r1 + 1, S.sel.c1, false); }
            return;
          }
          if (k === 'BACK') fi.value = fi.value.slice(0, -1);
          else if (k === 'CLR') fi.value = '';
          else fi.value += k;
          if (S.editing && ed) ed.value = fi.value;
          const sh = activeSheet();
          if (sh) { const { colLeft, rowTop } = computeOffsets(sh); renderFormulaRefHighlights(colLeft, rowTop); }
        });
      });

      // Virtual Grid Mouse, Resize, Drag-Fill & Keyboard Navigation
      const scroller = byId('s5GridScroll');
      if (scroller) {
        scroller.addEventListener('scroll', () => renderVirtualGrid(), { passive: true });
        scroller.addEventListener('pointerdown', (e) => {
          if (e.isPrimary === false) return;
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          // Column / Row resize
          if (e.target.dataset && e.target.dataset.resizeCol !== undefined) {
            e.preventDefault();
            const col = Number(e.target.dataset.resizeCol), sh = activeSheet();
            const startX = e.clientX, startW = getColW(sh, col);
            const onMove = (ev) => { sh.colWidths[col] = Math.max(40, Math.min(400, startW + ev.clientX - startX)); renderVirtualGrid(); };
            const onUp = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); scheduleSave(); };
            window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
            return;
          }
          if (e.target.dataset && e.target.dataset.resizeRow !== undefined) {
            e.preventDefault();
            const row = Number(e.target.dataset.resizeRow), sh = activeSheet();
            const startY = e.clientY, startH = getRowH(sh, row);
            const onMove = (ev) => { sh.rowHeights[row] = Math.max(20, Math.min(200, startH + ev.clientY - startY)); renderVirtualGrid(); };
            const onUp = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); scheduleSave(); };
            window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
            return;
          }
          // Corner Select All, Col Header & Row Header selection
          if (e.target.id === 's5CornerBtn') {
            S.sel = { r1: 0, c1: 0, r2: TOTAL_ROWS - 1, c2: TOTAL_COLS - 1 };
            renderVirtualGrid(); syncFormulaBar(); updateStatusAggregator();
            return;
          }
          const colHdr = e.target.closest ? e.target.closest('.s5-col-hdr') : null;
          if (colHdr && colHdr.dataset.col !== undefined) {
            const c = Number(colHdr.dataset.col);
            S.sel = { r1: 0, c1: c, r2: TOTAL_ROWS - 1, c2: c };
            renderVirtualGrid(); syncFormulaBar(); updateStatusAggregator();
            return;
          }
          const rowHdr = e.target.closest ? e.target.closest('.s5-row-hdr') : null;
          if (rowHdr && rowHdr.dataset.row !== undefined) {
            const r = Number(rowHdr.dataset.row);
            S.sel = { r1: r, c1: 0, r2: r, c2: TOTAL_COLS - 1 };
            renderVirtualGrid(); syncFormulaBar(); updateStatusAggregator();
            return;
          }
          // Drag-fill handle (supports down, up, right, left via Pointer Events for mouse + iPad touch)
          if (e.target.id === 's5FillHandle') {
            e.preventDefault();
            S.draggingFill = true;
            const onFillMove = (ev) => {
              const hit = document.elementFromPoint(ev.clientX, ev.clientY);
              const hitCell = hit && hit.closest ? hit.closest('.s5-cell') : null;
              if (hitCell) S.fillTarget = { r: Number(hitCell.dataset.r), c: Number(hitCell.dataset.c) };
            };
            const onUp = () => {
              window.removeEventListener('pointermove', onFillMove);
              window.removeEventListener('pointerup', onUp);
              window.removeEventListener('pointercancel', onUp);
              if (S.draggingFill && S.fillTarget) {
                const sh = activeSheet();
                const r1 = Math.min(S.sel.r1, S.sel.r2), r2 = Math.max(S.sel.r1, S.sel.r2);
                const c1 = Math.min(S.sel.c1, S.sel.c2), c2 = Math.max(S.sel.c1, S.sel.c2);
                const { r: tr, c: tc } = S.fillTarget;
                let mutated = false;
                if (tr > r2) {
                  if (window.__sdsV6S11?.isRangeEditBlocked?.(sh, r2 + 1, c1, tr, c2)) { S.draggingFill = false; S.fillTarget = null; return; }
                  pushUndoSnapshot(); mutated = true;
                  for (let c = c1; c <= c2; c++) {
                    const seeds = [];
                    for (let r = r1; r <= r2; r++) seeds.push(sh.cells[cellKey(r, c)] || '');
                    const seq = generateFillSequence(seeds, tr - r2, 1, 'row');
                    seq.forEach((v, i) => { if (v === '') delete sh.cells[cellKey(r2 + 1 + i, c)]; else sh.cells[cellKey(r2 + 1 + i, c)] = v; });
                  }
                  S.sel.r2 = tr;
                } else if (tr < r1) {
                  if (window.__sdsV6S11?.isRangeEditBlocked?.(sh, tr, c1, r1 - 1, c2)) { S.draggingFill = false; S.fillTarget = null; return; }
                  pushUndoSnapshot(); mutated = true;
                  for (let c = c1; c <= c2; c++) {
                    const seeds = [];
                    for (let r = r2; r >= r1; r--) seeds.push(sh.cells[cellKey(r, c)] || '');
                    const seq = generateFillSequence(seeds, r1 - tr, -1, 'row');
                    seq.forEach((v, i) => { if (v === '') delete sh.cells[cellKey(r1 - 1 - i, c)]; else sh.cells[cellKey(r1 - 1 - i, c)] = v; });
                  }
                  S.sel.r1 = tr;
                } else if (tc > c2) {
                  if (window.__sdsV6S11?.isRangeEditBlocked?.(sh, r1, c2 + 1, r2, tc)) { S.draggingFill = false; S.fillTarget = null; return; }
                  pushUndoSnapshot(); mutated = true;
                  for (let r = r1; r <= r2; r++) {
                    const seeds = [];
                    for (let c = c1; c <= c2; c++) seeds.push(sh.cells[cellKey(r, c)] || '');
                    const seq = generateFillSequence(seeds, tc - c2, 1, 'col');
                    seq.forEach((v, i) => { if (v === '') delete sh.cells[cellKey(r, c2 + 1 + i)]; else sh.cells[cellKey(r, c2 + 1 + i)] = v; });
                  }
                  S.sel.c2 = tc;
                } else if (tc < c1) {
                  if (window.__sdsV6S11?.isRangeEditBlocked?.(sh, r1, tc, r2, c1 - 1)) { S.draggingFill = false; S.fillTarget = null; return; }
                  pushUndoSnapshot(); mutated = true;
                  for (let r = r1; r <= r2; r++) {
                    const seeds = [];
                    for (let c = c2; c >= c1; c--) seeds.push(sh.cells[cellKey(r, c)] || '');
                    const seq = generateFillSequence(seeds, c1 - tc, -1, 'col');
                    seq.forEach((v, i) => { if (v === '') delete sh.cells[cellKey(r, c1 - 1 - i)]; else sh.cells[cellKey(r, c1 - 1 - i)] = v; });
                  }
                  S.sel.c1 = tc;
                }
                if (mutated) { scheduleSave(); recalcAndRender(); }
              }
              S.draggingFill = false; S.fillTarget = null;
            };
            window.addEventListener('pointermove', onFillMove);
            window.addEventListener('pointerup', onUp);
            window.addEventListener('pointercancel', onUp);
            return;
          }
          const cell = e.target.closest ? e.target.closest('.s5-cell') : null;
          if (cell) {
            const isBadge = Boolean(e.target.closest && e.target.closest('.s6-dd-badge'));
            if (S.editing) commitInlineEditor(0, 0);
            const r = Number(cell.dataset.r), c = Number(cell.dataset.c);
            const now = Date.now();
            const isDblPtr = !e.shiftKey && Boolean(S._lastPtrCell && S._lastPtrCell.r === r && S._lastPtrCell.c === c && (now - S._lastPtrCell.t) <= 450);
            S._wasSameCell = (S.sel.r1 === r && S.sel.c1 === c && S.sel.r2 === r && S.sel.c2 === c);
            S._didDragSel = false;
            moveSelection(r, c, e.shiftKey);
            if (isBadge || isDblPtr) {
              S._lastPtrCell = null;
              const shNow = activeSheet();
              if (shNow && shNow.validations && shNow.validations[r + ',' + c] && window.__sdsOpenValDropdown) {
                e.preventDefault();
                window.__sdsOpenValDropdown(r, c);
                return;
              }
              if (isDblPtr) {
                e.preventDefault();
                openInlineEditor();
                return;
              }
            } else {
              S._lastPtrCell = { r, c, t: now };
            }
            S.draggingSel = (e.pointerType === 'mouse');
            const onUp = () => { S.draggingSel = false; window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); };
            window.addEventListener('pointerup', onUp);
            window.addEventListener('pointercancel', onUp);
          }
        });
        scroller.addEventListener('pointermove', (e) => {
          const cell = e.target.closest ? e.target.closest('.s5-cell') : null;
          if (!cell) return;
          const r = Number(cell.dataset.r), c = Number(cell.dataset.c);
          if (S.draggingSel) {
            if (r !== S.sel.r1 || c !== S.sel.c1) S._didDragSel = true;
            S.sel.r2 = r; S.sel.c2 = c; renderVirtualGrid(); updateStatusAggregator();
          }
          else if (S.draggingFill) { S.fillTarget = { r, c }; }
        });
        // v8.0-r20: Single tap/click strictly selects cell; Double tap (<=400ms on same cell) or mouse dblclick opens inline editor
        scroller.addEventListener('click', (e) => {
          if (e.shiftKey || S._didDragSel) return;
          if (e.target && e.target.closest && e.target.closest('input, button, select, textarea, .s5-fill-handle')) return;
          const cell = e.target.closest ? e.target.closest('.s5-cell') : null;
          if (!cell) { S._lastCellTap = null; return; }
          const r = Number(cell.dataset.r), c = Number(cell.dataset.c);
          const now = Date.now();
          const prev = S._lastCellTap;
          const isDoubleTap = Boolean(prev && prev.r === r && prev.c === c && (now - prev.t) <= 400);
          if (S.sel.r1 !== r || S.sel.c1 !== c) moveSelection(r, c, false);
          if (isDoubleTap) {
            S._lastCellTap = null;
            openInlineEditor();
          } else {
            S._lastCellTap = { r, c, t: now };
          }
        });
        scroller.addEventListener('dblclick', (e) => {
          S._lastCellTap = null;
          if (e.target.dataset && e.target.dataset.resizeCol !== undefined) {
            const col = Number(e.target.dataset.resizeCol), sh = activeSheet();
            if (sh) {
              const comp = S.computed[sh.id] || {};
              let maxLen = 6;
              Object.keys(sh.cells || {}).forEach((k) => {
                const [, c] = k.split(',').map(Number);
                if (c === col) maxLen = Math.max(maxLen, formatDisplayVal(comp[k]).length);
              });
              sh.colWidths[col] = Math.max(60, Math.min(320, maxLen * 8 + 20));
              scheduleSave(); renderVirtualGrid();
            }
            return;
          }
          const cell = e.target.closest ? e.target.closest('.s5-cell') : null;
          if (cell) { moveSelection(Number(cell.dataset.r), Number(cell.dataset.c), false); if (!S.editing) openInlineEditor(); }
        });
        scroller.addEventListener('keydown', (e) => {
          if (S.editing) return;
          if (e.target && e.target.closest && e.target.closest('select, input, textarea')) return;
          const ctrl = e.ctrlKey || e.metaKey;
          const sh = activeSheet();
          if (ctrl && e.key.toLowerCase() === 'z') { e.preventDefault(); byId('s5UndoBtn')?.click(); return; }
          if (ctrl && e.key.toLowerCase() === 'y') { e.preventDefault(); byId('s5RedoBtn')?.click(); return; }
          if (ctrl && e.key.toLowerCase() === 'd') { e.preventDefault(); fillDirection('down'); return; }
          if (ctrl && e.key.toLowerCase() === 'r') { e.preventDefault(); fillDirection('right'); return; }
          if (e.key === 'F2') { e.preventDefault(); openInlineEditor(); return; }
          if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            const r1 = Math.min(S.sel.r1, S.sel.r2), r2 = Math.max(S.sel.r1, S.sel.r2);
            const c1 = Math.min(S.sel.c1, S.sel.c2), c2 = Math.max(S.sel.c1, S.sel.c2);
            if (window.__sdsV6S11?.isRangeEditBlocked?.(sh, r1, c1, r2, c2)) return;
            pushUndoSnapshot();
            for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) delete sh.cells[cellKey(r, c)];
            scheduleSave(); recalcAndRender(); return;
          }
          if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault();
            let dr = e.key === 'ArrowDown' ? 1 : (e.key === 'ArrowUp' ? -1 : 0);
            let dc = e.key === 'ArrowRight' ? 1 : (e.key === 'ArrowLeft' ? -1 : 0);
            let cr = e.shiftKey ? S.sel.r2 : S.sel.r1;
            let cc = e.shiftKey ? S.sel.c2 : S.sel.c1;
            let nr = cr + dr, nc = cc + dc;
            if (ctrl && sh) {
              const startFilled = Boolean(sh.cells[cellKey(cr, cc)]);
              while (cr + dr >= 0 && cr + dr < TOTAL_ROWS && cc + dc >= 0 && cc + dc < TOTAL_COLS) {
                const nextFilled = Boolean(sh.cells[cellKey(cr + dr, cc + dc)]);
                if (startFilled && !nextFilled) break;
                cr += dr; cc += dc;
                if (!startFilled && nextFilled) break;
              }
              nr = cr; nc = cc;
            }
            moveSelection(nr, nc, e.shiftKey); return;
          }
          if (e.key === 'Tab') { e.preventDefault(); moveSelection(S.sel.r1, S.sel.c1 + (e.shiftKey ? -1 : 1), false); return; }
          if (e.key === 'Enter') { e.preventDefault(); moveSelection(S.sel.r1 + (e.shiftKey ? -1 : 1), S.sel.c1, false); return; }
          if (!ctrl && !e.altKey && e.key.length === 1) { e.preventDefault(); openInlineEditor(e.key); }
        });

        function serializeSelectionTsv(sh) {
          const r1 = Math.min(S.sel.r1, S.sel.r2), r2 = Math.max(S.sel.r1, S.sel.r2);
          const c1 = Math.min(S.sel.c1, S.sel.c2), c2 = Math.max(S.sel.c1, S.sel.c2);
          const rows = [];
          for (let r = r1; r <= r2; r++) {
            const line = [];
            for (let c = c1; c <= c2; c++) {
              const v = sh.cells[cellKey(r, c)] || '';
              line.push(/[\t\n"]/.test(v) ? ('"' + v.replace(/"/g, '""') + '"') : v);
            }
            rows.push(line.join('\t'));
          }
          return rows.join('\n');
        }

        function parseTsvClipboard(txt) {
          const clean = String(txt || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n$/, '');
          const rows = []; let row = [], cell = '', inQ = false;
          for (let i = 0; i < clean.length; i++) {
            const ch = clean[i];
            if (inQ) {
              if (ch === '"' && clean[i + 1] === '"') { cell += '"'; i++; }
              else if (ch === '"') inQ = false;
              else cell += ch;
            } else {
              if (ch === '"' && cell === '') inQ = true;
              else if (ch === '\t') { row.push(cell); cell = ''; }
              else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
              else cell += ch;
            }
          }
          row.push(cell); rows.push(row);
          return rows;
        }

        // TSV Copy / Cut / Paste
        scroller.addEventListener('copy', (e) => {
          const sh = activeSheet(); if (!sh || S.editing) return;
          e.clipboardData?.setData('text/plain', serializeSelectionTsv(sh));
          e.preventDefault();
        });
        scroller.addEventListener('cut', (e) => {
          const sh = activeSheet(); if (!sh || S.editing) return;
          e.clipboardData?.setData('text/plain', serializeSelectionTsv(sh));
          e.preventDefault();
          const r1 = Math.min(S.sel.r1, S.sel.r2), r2 = Math.max(S.sel.r1, S.sel.r2);
          const c1 = Math.min(S.sel.c1, S.sel.c2), c2 = Math.max(S.sel.c1, S.sel.c2);
          if (window.__sdsV6S11?.isRangeEditBlocked?.(sh, r1, c1, r2, c2)) return;
          pushUndoSnapshot();
          for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) delete sh.cells[cellKey(r, c)];
          scheduleSave(); recalcAndRender();
        });
        scroller.addEventListener('paste', (e) => {
          const sh = activeSheet(); if (!sh || S.editing) return;
          const txt = e.clipboardData?.getData('text/plain');
          if (!txt) return;
          e.preventDefault();
          const rows = parseTsvClipboard(txt);
          const maxColLen = Math.max(1, ...rows.map((r) => r.length));
          if (window.__sdsV6S11?.isRangeEditBlocked?.(sh, S.sel.r1, S.sel.c1, Math.min(TOTAL_ROWS - 1, S.sel.r1 + rows.length - 1), Math.min(TOTAL_COLS - 1, S.sel.c1 + maxColLen - 1))) return;
          pushUndoSnapshot();
          rows.forEach((cols, ri) => {
            cols.forEach((val, ci) => {
              const r = S.sel.r1 + ri, c = S.sel.c1 + ci;
              if (r < TOTAL_ROWS && c < TOTAL_COLS) {
                if (val === '') delete sh.cells[cellKey(r, c)]; else sh.cells[cellKey(r, c)] = val;
              }
            });
          });
          scheduleSave(); recalcAndRender();
        });
      }

      // Register Ctrl+K Palette Commands
      window.__sdsExtraCommands = (window.__sdsExtraCommands || []).concat([
        { label: 'Sheet: Open / Switch to Spreadsheet', run: () => window.__sdsV6S3?.setWorkspaceMode('sheet') },
        { label: 'Sheet: New Workbook from Template', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); byId('s5NewWbBtn')?.click(); } },
        { label: 'Sheet: AutoSum Selection', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); runAutoSum(); } },
        { label: 'Sheet: Toggle Big-Button Tablet Numpad', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); byId('s5NumpadToggleBtn')?.click(); } },
        { label: 'Sheet: Recalculate Workbook', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); recalcAndRender(); } },
      ]);

      window.__sdsV6S5 = {
        version: 'v6.0-S5-B5',
        getState: () => S,
        activeWb,
        activeSheet,
        cellKey,
        pushUndoSnapshot,
        scheduleSave,
        recalcAndRender,
        renderVirtualGrid,
        renderWorkbookControls,
        setCellValue,
        moveSelection,
        dbPut,
        makeSheet,
        makeTemplateWorkbook,
        formatDisplayVal,
        serialToDate,
        dateToSerial,
        computeOffsets,
        getColW,
        getRowH,
        TOTAL_ROWS,
        TOTAL_COLS,
        renameSheetInFormulas,
        initSheetOnce,
        colIndexToLabel,
        labelToColIndex,
        parseCellRef,
        formatCellRef,
        rewriteFormulaForOffset,
        shiftFormulaOnInsertDelete,
        tokenizeFormula,
        parseFormulaToAst,
        evaluateWorkbook,
        generateFillSequence,
      };
    })();
;

/* --- [block 15] inline --- */
;
(function initV6SprintS6ExcelPro() {
      const byId = (id) => document.getElementById(id);
      const getS5 = () => window.__sdsV6S5;
      const MONTHS_3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

      function xmlEsc(s) {
        return String(s == null ? '' : s)
          .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
          .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
      }
      function xmlUnesc(s) {
        return String(s == null ? '' : s)
          .replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&gt;/g, '>')
          .replace(/&lt;/g, '<').replace(/&amp;/g, '&');
      }

      // ===== 1. Indian ₹ Lakh/Crore & Global Number Formatters =====
      function formatIndianInr(num, decimals) {
        const d = typeof decimals === 'number' ? Math.max(0, Math.min(6, decimals)) : 2;
        if (!Number.isFinite(num)) return String(num);
        const absStr = Math.abs(num).toFixed(d);
        const neg = num < 0 && Number(absStr) !== 0;
        const [intPart, fracPart] = absStr.split('.');
        let grouped;
        if (intPart.length <= 3) {
          grouped = intPart;
        } else {
          const last3 = intPart.slice(-3);
          const rest = intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
          grouped = rest + ',' + last3;
        }
        return (neg ? '-₹' : '₹') + grouped + (fracPart !== undefined ? ('.' + fracPart) : '');
      }

      function formatNumberWithStyle(val, st) {
        const s5 = getS5();
        if (val === null || val === undefined || val === '') return '';
        if (typeof val !== 'number' || !Number.isFinite(val)) return s5 ? s5.formatDisplayVal(val) : String(val);
        const fmt = (st && st.numFmt) || 'general';
        const hasCustomDec = st && typeof st.decimals === 'number';
        const dec = hasCustomDec ? Math.max(0, Math.min(6, st.decimals)) : 2;
        if (fmt === 'inr') return formatIndianInr(val, dec);
        if (fmt === 'usd' || fmt === 'eur' || fmt === 'gbp') {
          const sym = fmt === 'usd' ? '$' : (fmt === 'eur' ? '€' : '£');
          const neg = val < 0;
          const body = Math.abs(val).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
          return (neg ? '-' : '') + sym + body;
        }
        if (fmt === 'percent') return (val * 100).toFixed(hasCustomDec ? dec : 1) + '%';
        if (fmt === 'scientific') return val.toExponential(hasCustomDec ? dec : 2).toUpperCase();
        if (fmt === 'date_iso' || fmt === 'date_short') {
          const d = s5 ? s5.serialToDate(val) : new Date(Date.UTC(1899, 11, 30) + Math.floor(val) * 86400000);
          const y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate();
          if (fmt === 'date_iso') return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
          return String(day).padStart(2, '0') + ' ' + MONTHS_3[m] + ' ' + y;
        }
        if (hasCustomDec) return val.toFixed(dec);
        return s5 ? s5.formatDisplayVal(val) : String(val);
      }

      // ===== 2. Sheet Metadata Helpers (styles, merges, notes, validations, filters) =====
      function ensureSheetMeta(sh) {
        if (!sh.styles) sh.styles = {};
        if (!sh.merges) sh.merges = [];
        if (!sh.notes) sh.notes = {};
        if (!sh.validations) sh.validations = {};
        if (!sh.filters) sh.filters = { enabled: false, rules: {} };
        return sh;
      }

      function findMergeForCell(sh, r, c) {
        if (!sh || !Array.isArray(sh.merges)) return null;
        return sh.merges.find((m) => r >= m.r1 && r <= m.r2 && c >= m.c1 && c <= m.c2) || null;
      }

      function isRowHidden(sh, r) {
        if (!sh || !sh.filters || !sh.filters.enabled || r === 0) return false;
        const rules = sh.filters.rules || {};
        const cols = Object.keys(rules);
        if (!cols.length) return false;
        const s5 = getS5();
        const comp = s5 && s5.getState().computed[sh.id] ? s5.getState().computed[sh.id] : {};
        for (const cStr of cols) {
          const allowed = rules[cStr];
          if (!Array.isArray(allowed)) continue;
          const k = r + ',' + cStr;
          const st = sh.styles && sh.styles[k];
          const disp = formatNumberWithStyle(comp[k], st);
          if (!allowed.includes(disp)) return true;
        }
        return false;
      }

      function decorateCell(el, sh, r, c, val, colLeft, rowTop, getColW, getRowH) {
        ensureSheetMeta(sh);
        const k = r + ',' + c;
        const st = sh.styles[k];
        const merge = findMergeForCell(sh, r, c);
        if (merge) {
          if (merge.r1 !== r || merge.c1 !== c) {
            el.style.display = 'none';
            return;
          }
          let mw = 0, mh = 0;
          for (let cc = merge.c1; cc <= merge.c2; cc++) mw += getColW(sh, cc);
          for (let rr = merge.r1; rr <= merge.r2; rr++) mh += getRowH(sh, rr);
          el.style.width = mw + 'px';
          el.style.height = mh + 'px';
          el.style.zIndex = '6';
        }
        if (st) {
          if (st.bold) el.classList.add('s6-bold');
          if (st.italic) el.classList.add('s6-italic');
          if (st.underline) el.classList.add('s6-underline');
          if (st.wrap) el.classList.add('s6-wrap');
          if (st.color) el.style.color = st.color;
          if (st.bg) el.style.backgroundColor = st.bg;
          if (st.align) el.style.textAlign = st.align;
          if (st.valign === 'top' || st.valign === 'mid' || st.valign === 'bot') {
            el.classList.add('s6-v-' + st.valign);
            const effAlign = st.align || (typeof val === 'number' ? 'right' : 'left');
            el.style.justifyContent = effAlign === 'right' ? 'flex-end' : (effAlign === 'center' ? 'center' : 'flex-start');
          }
          if (st.border === 'all') el.classList.add('s6-b-all');
          else if (st.border === 'bottom') el.classList.add('s6-b-bottom');
          else if (st.border === 'outer') {
            if (st.bTop) el.style.borderTop = '2px solid #0f172a';
            if (st.bBot) el.style.borderBottom = '2px solid #0f172a';
            if (st.bLeft) el.style.borderLeft = '2px solid #0f172a';
            if (st.bRight) el.style.borderRight = '2px solid #0f172a';
          }
          if (st.checkbox) {
            el.textContent = '';
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.className = 's6-cb-input';
            cb.checked = val === true || String(val).toUpperCase() === 'TRUE';
            cb.addEventListener('click', (ev) => {
              ev.stopPropagation();
              getS5()?.setCellValue(r, c, cb.checked ? 'TRUE' : 'FALSE');
            });
            el.appendChild(cb);
          } else if (typeof val === 'number') {
            el.textContent = formatNumberWithStyle(val, st);
          }
        }
        if (sh.notes && sh.notes[k]) {
          el.title = (el.title ? el.title + '\n' : '') + 'Note: ' + sh.notes[k];
          const tri = document.createElement('span');
          tri.className = 's6-note-tri';
          el.appendChild(tri);
        }
        if (sh.validations && sh.validations[k]) {
          const dd = document.createElement('span');
          dd.className = 's6-dd-badge'; dd.textContent = '▾';
          el.appendChild(dd);
        }
        if (sh.filters && sh.filters.enabled && r === 0) {
          let maxDataCol = -1;
          Object.keys(sh.cells || {}).forEach((ck) => {
            if (!String(sh.cells[ck] || '').trim()) return;
            const cc = Number(ck.split(',')[1]);
            if (cc > maxDataCol) maxDataCol = cc;
          });
          if (maxDataCol >= 0 && c > maxDataCol) return;
          const btn = document.createElement('button');
          btn.type = 'button';
          const filtered = Array.isArray(sh.filters.rules && sh.filters.rules[String(c)]);
          btn.className = 's6-filter-chip' + (filtered ? ' is-filtered' : '');
          btn.textContent = '▾';
          btn.title = 'Filter column ' + getS5()?.colIndexToLabel(c);
          btn.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); });
          btn.addEventListener('click', (ev) => { ev.stopPropagation(); ev.preventDefault(); openFilterModal(c); });
          el.appendChild(btn);
        }
      }

      // ===== 3. Selection Style Mutators =====
      function getSelBounds() {
        const s5 = getS5();
        const sel = s5.getState().sel;
        return {
          r1: Math.min(sel.r1, sel.r2), r2: Math.max(sel.r1, sel.r2),
          c1: Math.min(sel.c1, sel.c2), c2: Math.max(sel.c1, sel.c2),
        };
      }

      function applyStyleToSelection(mutator) {
        const s5 = getS5(), sh = s5?.activeSheet();
        if (!sh) return;
        ensureSheetMeta(sh);
        s5.pushUndoSnapshot();
        const { r1, r2, c1, c2 } = getSelBounds();
        for (let r = r1; r <= r2; r++) {
          for (let c = c1; c <= c2; c++) {
            const k = r + ',' + c;
            if (!sh.styles[k]) sh.styles[k] = {};
            mutator(sh.styles[k], r, c, { r1, r2, c1, c2 });
          }
        }
        s5.scheduleSave();
        s5.renderVirtualGrid();
      }

      // ===== 4. Multi-Column Sort, Filter, Cleaners, Go To Special, Validation =====
      function getDataRegion(sh) {
        const { r1, r2, c1, c2 } = getSelBounds();
        if (r2 > r1 || c2 > c1) return { r1, r2, c1, c2 };
        let maxR = 0, maxC = 0;
        Object.keys(sh.cells || {}).forEach((k) => {
          const [r, c] = k.split(',').map(Number);
          if (r > maxR) maxR = r;
          if (c > maxC) maxC = c;
        });
        return { r1: 0, r2: maxR, c1: 0, c2: maxC };
      }

      function sortSheetRegion(sh, region, keys, hasHeader) {
        const s5 = getS5();
        const comp = (s5 && s5.getState().computed[sh.id]) || {};
        ensureSheetMeta(sh);
        const startR = hasHeader ? region.r1 + 1 : region.r1;
        let endR = region.r2;
        while (endR > startR) {
          const firstVal = String(sh.cells[endR + ',' + region.c1] || '').trim();
          let hasAggFormula = false;
          for (let c = region.c1; c <= region.c2; c++) {
            const raw = String(sh.cells[endR + ',' + c] || '');
            if (/^=\s*(SUM|AVERAGE|AVG|COUNT|COUNTA|COUNTIF|SUBTOTAL|MIN|MAX)\s*\(/i.test(raw)) { hasAggFormula = true; break; }
          }
          if (/^(grand\s+)?total\b|^subtotal\b|^summary\b/i.test(firstVal) || hasAggFormula) {
            endR--;
          } else {
            break;
          }
        }
        if (startR >= endR) return;
        const rows = [];
        for (let r = startR; r <= endR; r++) {
          const snap = { origR: r, cells: {}, styles: {}, notes: {}, vals: {} };
          for (let c = region.c1; c <= region.c2; c++) {
            const k = r + ',' + c;
            if (sh.cells[k] !== undefined) snap.cells[c] = sh.cells[k];
            if (sh.styles[k] !== undefined) snap.styles[c] = sh.styles[k];
            if (sh.notes[k] !== undefined) snap.notes[c] = sh.notes[k];
            if (sh.validations[k] !== undefined) snap.vals[c] = sh.validations[k];
          }
          rows.push(snap);
        }
        rows.sort((a, b) => {
          for (const key of keys) {
            if (key.col < 0) continue;
            const va = comp[a.origR + ',' + key.col];
            const vb = comp[b.origR + ',' + key.col];
            const ea = va === undefined || va === '', eb = vb === undefined || vb === '';
            if (ea && eb) continue;
            if (ea) return 1;
            if (eb) return -1;
            let cmp = 0;
            if (typeof va === 'number' && typeof vb === 'number') cmp = va - vb;
            else cmp = String(va).localeCompare(String(vb), undefined, { numeric: true, sensitivity: 'base' });
            if (cmp !== 0) return key.dir === 'desc' ? -cmp : cmp;
          }
          return a.origR - b.origR;
        });
        rows.forEach((snap, i) => {
          const r = startR + i;
          const dRow = r - snap.origR;
          for (let c = region.c1; c <= region.c2; c++) {
            const k = r + ',' + c;
            if (snap.cells[c] !== undefined) {
              const raw = snap.cells[c];
              sh.cells[k] = (typeof raw === 'string' && raw.startsWith('=') && dRow !== 0 && s5)
                ? s5.rewriteFormulaForOffset(raw, dRow, 0) : raw;
            } else delete sh.cells[k];
            if (snap.styles[c] !== undefined) sh.styles[k] = snap.styles[c]; else delete sh.styles[k];
            if (snap.notes[c] !== undefined) sh.notes[k] = snap.notes[c]; else delete sh.notes[k];
            if (snap.vals[c] !== undefined) sh.validations[k] = snap.vals[c]; else delete sh.validations[k];
          }
        });
      }

      let activeFilterCol = -1;
      let filterAllVals = [];
      let filterSelectedSet = new Set();
      function openFilterModal(col) {
        const s5 = getS5(), sh = s5?.activeSheet();
        if (!sh) return;
        ensureSheetMeta(sh);
        activeFilterCol = col;
        const comp = s5.getState().computed[sh.id] || {};
        const reg = getDataRegion(sh);
        const valsSet = new Set();
        for (let r = 1; r <= reg.r2; r++) {
          const k = r + ',' + col;
          valsSet.add(formatNumberWithStyle(comp[k], sh.styles[k]));
        }
        filterAllVals = Array.from(valsSet).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        const existing = sh.filters.rules[String(col)];
        filterSelectedSet = new Set(Array.isArray(existing) ? existing : filterAllVals);
        const title = byId('s6FilterTitle'), host = byId('s6FilterChecklist'), search = byId('s6FilterSearch');
        if (title) title.textContent = 'Filter Column ' + s5.colIndexToLabel(col);
        if (search) search.value = '';
        const renderList = (q) => {
          if (!host) return;
          host.innerHTML = '';
          filterAllVals.filter((v) => !q || v.toLowerCase().includes(q.toLowerCase())).forEach((v) => {
            const lbl = document.createElement('label');
            lbl.className = 'flex items-center gap-2 cursor-pointer';
            const cb = document.createElement('input');
            cb.type = 'checkbox'; cb.value = v;
            cb.checked = filterSelectedSet.has(v);
            cb.addEventListener('change', () => {
              if (cb.checked) filterSelectedSet.add(v); else filterSelectedSet.delete(v);
            });
            lbl.appendChild(cb);
            lbl.appendChild(document.createTextNode(v === '' ? '(Blanks)' : v));
            host.appendChild(lbl);
          });
        };
        renderList('');
        if (search) search.oninput = () => renderList(search.value);
        byId('s6FilterModal')?.classList.remove('hidden');
      }

      function resolveValidationOptions(sh, ruleStr) {
        const s5 = getS5();
        const raw = String(ruleStr || '').trim();
        if (!raw) return [];
        if (raw.startsWith('=')) {
          const parts = raw.slice(1).split(':');
          const a = s5.parseCellRef(parts[0]), b = parts[1] ? s5.parseCellRef(parts[1]) : a;
          if (!a || !b) return [];
          const comp = s5.getState().computed[sh.id] || {};
          const opts = [];
          for (let r = Math.min(a.row, b.row); r <= Math.max(a.row, b.row); r++) {
            for (let c = Math.min(a.col, b.col); c <= Math.max(a.col, b.col); c++) {
              const v = comp[r + ',' + c];
              if (v !== undefined && v !== '') opts.push(String(v));
            }
          }
          return opts;
        }
        return raw.split(',').map((s) => s.trim()).filter(Boolean);
      }

      // ===== 5. Built-In Stacked/Clustered Bar & Column SVG Chart Builder =====
      const CHART_PALETTE = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];
      function buildSvgChart(sh, region, chartType, title) {
        const s5 = getS5();
        const comp = (s5 && s5.getState().computed[sh.id]) || {};
        const labels = [], seriesNames = [], seriesData = [];
        const singleCol = region.c1 === region.c2;
        const firstSeriesCol = singleCol ? region.c1 : region.c1 + 1;
        const hasSeriesHdr = typeof comp[region.r1 + ',' + firstSeriesCol] === 'string';
        const dataStartR = hasSeriesHdr ? region.r1 + 1 : region.r1;
        const numSeries = singleCol ? 1 : (region.c2 - region.c1);
        for (let s = 0; s < numSeries; s++) {
          const c = firstSeriesCol + s;
          seriesNames.push(hasSeriesHdr ? String(comp[region.r1 + ',' + c] || ('Series ' + (s + 1))) : ('Series ' + (s + 1)));
          seriesData.push([]);
        }
        for (let r = dataStartR; r <= region.r2; r++) {
          labels.push(singleCol ? ('Row ' + (r + 1)) : String(comp[r + ',' + region.c1] ?? ('Row ' + (r + 1))));
          for (let s = 0; s < numSeries; s++) {
            const v = comp[r + ',' + (firstSeriesCol + s)];
            seriesData[s].push(typeof v === 'number' && Number.isFinite(v) ? v : 0);
          }
        }
        const W = 480, H = 280, padL = 56, padR = 16, padT = 32, padB = 46;
        const plotW = W - padL - padR, plotH = H - padT - padB;
        const isStacked = chartType.startsWith('stacked_');
        const isBar = chartType.endsWith('bar');
        let minVal = 0, maxVal = 0;
        if (isStacked) {
          for (let i = 0; i < labels.length; i++) {
            let pos = 0, neg = 0;
            for (let s = 0; s < numSeries; s++) {
              const v = seriesData[s][i];
              if (v >= 0) pos += v; else neg += v;
            }
            if (pos > maxVal) maxVal = pos;
            if (neg < minVal) minVal = neg;
          }
        } else {
          for (let s = 0; s < numSeries; s++) {
            for (const v of seriesData[s]) {
              if (v > maxVal) maxVal = v;
              if (v < minVal) minVal = v;
            }
          }
        }
        if (maxVal === minVal) maxVal = minVal + 4;
        const span = maxVal - minVal;
        const fmtTick = (n) => Math.abs(span) < 4 ? String(Math.round(n * 100) / 100) : String(Math.round(n));
        let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="font-family:Inter,system-ui,sans-serif;background:#ffffff">`;
        svg += `<text x="${W / 2}" y="18" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">${xmlEsc(title || 'Chart')}</text>`;
        const nCats = Math.max(1, labels.length);
        if (!isBar) {
          const valToY = (v) => padT + plotH - ((v - minVal) / span) * plotH;
          const zeroY = valToY(0);
          for (let g = 0; g <= 4; g++) {
            const gv = minVal + (span * g) / 4;
            const y = valToY(gv);
            svg += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="${Math.abs(gv) < 1e-9 ? '#94a3b8' : '#e2e8f0'}" stroke-width="1"/>`;
            svg += `<text x="${padL - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="#64748b">${fmtTick(gv)}</text>`;
          }
          const slotW = plotW / nCats;
          labels.forEach((lbl, i) => {
            const x0 = padL + i * slotW + slotW * 0.14;
            const grpW = slotW * 0.72;
            if (isStacked) {
              let posAcc = 0, negAcc = 0;
              for (let s = 0; s < numSeries; s++) {
                const v = seriesData[s][i];
                const yA = v >= 0 ? valToY(posAcc + v) : valToY(negAcc);
                const yB = v >= 0 ? valToY(posAcc) : valToY(negAcc + v);
                if (v >= 0) posAcc += v; else negAcc += v;
                svg += `<rect x="${x0.toFixed(1)}" y="${Math.min(yA, yB).toFixed(1)}" width="${grpW.toFixed(1)}" height="${Math.abs(yB - yA).toFixed(1)}" fill="${CHART_PALETTE[s % CHART_PALETTE.length]}"><title>${xmlEsc(lbl + ' - ' + seriesNames[s] + ': ' + v)}</title></rect>`;
              }
            } else {
              const bw = grpW / numSeries;
              for (let s = 0; s < numSeries; s++) {
                const v = seriesData[s][i];
                const yV = valToY(v);
                svg += `<rect x="${(x0 + s * bw).toFixed(1)}" y="${Math.min(zeroY, yV).toFixed(1)}" width="${Math.max(2, bw - 2).toFixed(1)}" height="${Math.abs(zeroY - yV).toFixed(1)}" fill="${CHART_PALETTE[s % CHART_PALETTE.length]}"><title>${xmlEsc(lbl + ' - ' + seriesNames[s] + ': ' + v)}</title></rect>`;
              }
            }
            svg += `<text x="${(padL + (i + 0.5) * slotW).toFixed(1)}" y="${H - padB + 14}" text-anchor="middle" font-size="10" fill="#334155">${xmlEsc(lbl.slice(0, 12))}</text>`;
          });
        } else {
          const valToX = (v) => padL + ((v - minVal) / span) * plotW;
          const zeroX = valToX(0);
          for (let g = 0; g <= 4; g++) {
            const gv = minVal + (span * g) / 4;
            const x = valToX(gv);
            svg += `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT + plotH}" stroke="${Math.abs(gv) < 1e-9 ? '#94a3b8' : '#e2e8f0'}" stroke-width="1"/>`;
            svg += `<text x="${x.toFixed(1)}" y="${padT + plotH + 14}" text-anchor="middle" font-size="10" fill="#64748b">${fmtTick(gv)}</text>`;
          }
          const slotH = plotH / nCats;
          labels.forEach((lbl, i) => {
            const y0 = padT + i * slotH + slotH * 0.14;
            const grpH = slotH * 0.72;
            if (isStacked) {
              let posAcc = 0, negAcc = 0;
              for (let s = 0; s < numSeries; s++) {
                const v = seriesData[s][i];
                const xA = v >= 0 ? valToX(posAcc) : valToX(negAcc + v);
                const xB = v >= 0 ? valToX(posAcc + v) : valToX(negAcc);
                if (v >= 0) posAcc += v; else negAcc += v;
                svg += `<rect x="${Math.min(xA, xB).toFixed(1)}" y="${y0.toFixed(1)}" width="${Math.abs(xB - xA).toFixed(1)}" height="${grpH.toFixed(1)}" fill="${CHART_PALETTE[s % CHART_PALETTE.length]}"><title>${xmlEsc(lbl + ' - ' + seriesNames[s] + ': ' + v)}</title></rect>`;
              }
            } else {
              const bh = grpH / numSeries;
              for (let s = 0; s < numSeries; s++) {
                const v = seriesData[s][i];
                const xV = valToX(v);
                svg += `<rect x="${Math.min(zeroX, xV).toFixed(1)}" y="${(y0 + s * bh).toFixed(1)}" width="${Math.abs(xV - zeroX).toFixed(1)}" height="${Math.max(2, bh - 2).toFixed(1)}" fill="${CHART_PALETTE[s % CHART_PALETTE.length]}"><title>${xmlEsc(lbl + ' - ' + seriesNames[s] + ': ' + v)}</title></rect>`;
              }
            }
            svg += `<text x="${padL - 6}" y="${(padT + (i + 0.5) * slotH + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="#334155">${xmlEsc(lbl.slice(0, 10))}</text>`;
          });
        }
        // Legend
        let lx = padL;
        seriesNames.forEach((sn, s) => {
          svg += `<rect x="${lx}" y="${H - 16}" width="10" height="10" rx="2" fill="${CHART_PALETTE[s % CHART_PALETTE.length]}"/>`;
          svg += `<text x="${lx + 14}" y="${H - 7}" font-size="10" fill="#334155">${xmlEsc(sn.slice(0, 14))}</text>`;
          lx += Math.min(110, 26 + sn.length * 6);
        });
        svg += '</svg>';
        return svg;
      }

      // ===== 6. Native .xlsx OOXML Builder & Importer (JSZip) =====
      function buildXlsxPackage(wb) {
        const s5 = getS5();
        const computed = s5.evaluateWorkbook(wb);
        const sharedStrings = [];
        const ssIndex = new Map();
        const addSharedString = (str) => {
          const key = String(str);
          if (ssIndex.has(key)) return ssIndex.get(key);
          const idx = sharedStrings.length;
          sharedStrings.push(key);
          ssIndex.set(key, idx);
          return idx;
        };

        // Pre-built cellXfs style indices: 0..6 regular, 7..13 bold variants
        const FMT_TO_XF = { general: 0, inr: 1, usd: 2, eur: 3, gbp: 4, percent: 5, date_iso: 6, date_short: 6 };

        const sheetsXml = [];
        const wbSheetEntries = [];
        const wbRels = [];
        const ctOverrides = [];

        (wb.sheets || []).forEach((sh, idx) => {
          const sNum = idx + 1;
          const comp = computed[sh.id] || {};
          const byRow = new Map();
          Object.keys(sh.cells || {}).forEach((k) => {
            const [r, c] = k.split(',').map(Number);
            if (!byRow.has(r)) byRow.set(r, []);
            byRow.get(r).push({ r, c, k, raw: sh.cells[k] });
          });
          const sortedRows = Array.from(byRow.keys()).sort((a, b) => a - b);
          const rowsXml = sortedRows.map((r) => {
            const cells = byRow.get(r).sort((a, b) => a.c - b.c);
            const cXml = cells.map(({ c, k, raw }) => {
              const ref = s5.colIndexToLabel(c) + (r + 1);
              const st = sh.styles && sh.styles[k];
              const baseXf = (st && st.numFmt && FMT_TO_XF[st.numFmt] !== undefined) ? FMT_TO_XF[st.numFmt] : 0;
              const xf = (st && st.bold) ? (baseXf + 7) : baseXf;
              const sAttr = xf ? ` s="${xf}"` : '';
              const val = comp[k];
              if (typeof raw === 'string' && raw.startsWith('=')) {
                const fTag = `<f>${xmlEsc(raw.slice(1))}</f>`;
                if (typeof val === 'number' && Number.isFinite(val)) return `<c r="${ref}"${sAttr}>${fTag}<v>${val}</v></c>`;
                if (typeof val === 'boolean') return `<c r="${ref}" t="b"${sAttr}>${fTag}<v>${val ? 1 : 0}</v></c>`;
                const sVal = val == null ? '' : String(val);
                const isXErr = /^#(?:DIV\/0!|VALUE!|REF!|NAME\?|N\/A|NUM!|CYCLE!)$/.test(sVal);
                return `<c r="${ref}" t="${isXErr ? 'e' : 'str'}"${sAttr}>${fTag}<v>${xmlEsc(sVal)}</v></c>`;
              }
              if (typeof val === 'number' && Number.isFinite(val)) return `<c r="${ref}"${sAttr}><v>${val}</v></c>`;
              if (typeof val === 'boolean') return `<c r="${ref}" t="b"${sAttr}><v>${val ? 1 : 0}</v></c>`;
              const ssId = addSharedString(raw);
              return `<c r="${ref}" t="s"${sAttr}><v>${ssId}</v></c>`;
            }).join('');
            return `<row r="${r + 1}">${cXml}</row>`;
          }).join('');

          const mergesXml = (sh.merges && sh.merges.length)
            ? `<mergeCells count="${sh.merges.length}">` + sh.merges.map((m) =>
                `<mergeCell ref="${s5.colIndexToLabel(m.c1)}${m.r1 + 1}:${s5.colIndexToLabel(m.c2)}${m.r2 + 1}"/>`
              ).join('') + '</mergeCells>'
            : '';

          sheetsXml.push({
            path: `xl/worksheets/sheet${sNum}.xml`,
            xml: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
              `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rowsXml}</sheetData>${mergesXml}</worksheet>`,
          });
          const safeSheetName = String(sh.name || ('Sheet' + sNum)).replace(/[\\/?*[\]:]/g, '_').slice(0, 31) || ('Sheet' + sNum);
          wbSheetEntries.push(`<sheet name="${xmlEsc(safeSheetName)}" sheetId="${sNum}" r:id="rId${sNum}"/>`);
          wbRels.push(`<Relationship Id="rId${sNum}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${sNum}.xml"/>`);
          ctOverrides.push(`<Override PartName="/xl/worksheets/sheet${sNum}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);
        });

        const ssRid = (wb.sheets || []).length + 1;
        const stRid = ssRid + 1;
        const sharedStringsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${sharedStrings.length}" uniqueCount="${sharedStrings.length}">` +
          sharedStrings.map((s) => `<si><t xml:space="preserve">${xmlEsc(s)}</t></si>`).join('') + '</sst>';

        const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
          `<numFmts count="5">` +
          `<numFmt numFmtId="164" formatCode="&quot;₹&quot;#,##,##0.00"/>` +
          `<numFmt numFmtId="165" formatCode="&quot;$&quot;#,##0.00"/>` +
          `<numFmt numFmtId="166" formatCode="&quot;€&quot;#,##0.00"/>` +
          `<numFmt numFmtId="167" formatCode="&quot;£&quot;#,##0.00"/>` +
          `<numFmt numFmtId="168" formatCode="yyyy-mm-dd"/>` +
          `</numFmts>` +
          `<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>` +
          `<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>` +
          `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>` +
          `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
          `<cellXfs count="14">` +
          `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` +
          `<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>` +
          `<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>` +
          `<xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>` +
          `<xf numFmtId="167" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>` +
          `<xf numFmtId="10" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>` +
          `<xf numFmtId="168" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>` +
          `<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>` +
          `<xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>` +
          `<xf numFmtId="165" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>` +
          `<xf numFmtId="166" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>` +
          `<xf numFmtId="167" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>` +
          `<xf numFmtId="10" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>` +
          `<xf numFmtId="168" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>` +
          `</cellXfs></styleSheet>`;

        const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
          `<sheets>${wbSheetEntries.join('')}</sheets></workbook>`;

        const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
          wbRels.join('') +
          `<Relationship Id="rId${ssRid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>` +
          `<Relationship Id="rId${stRid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
          `</Relationships>`;

        const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
          `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
          `<Default Extension="xml" ContentType="application/xml"/>` +
          `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
          `<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>` +
          `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
          ctOverrides.join('') + `</Types>`;

        const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
          `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
          `</Relationships>`;

        return { contentTypesXml, rootRelsXml, workbookXml, workbookRelsXml, sharedStringsXml, stylesXml, sheetsXml };
      }

      function parseXlsxXmlToWorkbook(name, workbookXml, relsXml, sharedStringsXml, stylesXml, sheetXmlMap) {
        const s5 = getS5();
        // Parse shared strings
        const ss = [];
        const siRe = /<si\b[^>]*>([\s\S]*?)<\/si>/gi;
        let sim;
        while ((sim = siRe.exec(sharedStringsXml || '')) !== null) {
          const ts = [];
          const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/gi;
          let tm;
          while ((tm = tRe.exec(sim[1])) !== null) ts.push(xmlUnesc(tm[1]));
          ss.push(ts.join(''));
        }
        // Parse custom numFmts & cellXfs (attribute-order independent)
        const customFmts = {};
        (String(stylesXml || '').match(/<numFmt\b[^>]*>/gi) || []).forEach((tag) => {
          const idM = tag.match(/\bnumFmtId="(\d+)"/i);
          const codeM = tag.match(/\bformatCode="([^"]+)"/i);
          if (idM && codeM) customFmts[Number(idM[1])] = xmlUnesc(codeM[1]);
        });
        const xfFmtMap = [];
        const xfsBlock = (String(stylesXml || '').match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/i) || [])[1] || '';
        const xfRe = /<xf\b[^>]*>/gi;
        let xfm;
        while ((xfm = xfRe.exec(xfsBlock)) !== null) {
          const idM = xfm[0].match(/numFmtId="(\d+)"/i);
          const id = idM ? Number(idM[1]) : 0;
          const code = (customFmts[id] || '').toLowerCase();
          let fmt = 'general';
          if (id === 14 || id === 15 || id === 16 || id === 17 || code.includes('yyyy')) fmt = 'date_iso';
          else if (code.includes('₹')) fmt = 'inr';
          else if (code.includes('$')) fmt = 'usd';
          else if (code.includes('€')) fmt = 'eur';
          else if (code.includes('£')) fmt = 'gbp';
          else if (id === 9 || id === 10 || code.includes('%')) fmt = 'percent';
          xfFmtMap.push(fmt);
        }
        const normPath = (p) => String(p || '').replace(/\\/g, '/').replace(/^\/+/, '').replace(/^(?:\.\/)+/, '').replace(/^xl\//i, '').toLowerCase();
        const lowerSheetMap = {};
        Object.keys(sheetXmlMap || {}).forEach((k) => { lowerSheetMap[normPath(k)] = sheetXmlMap[k]; });
        const relTargets = {};
        (String(relsXml || '').match(/<Relationship\b[^>]*>/gi) || []).forEach((tag) => {
          const id = (tag.match(/\bId="([^"]+)"/i) || [])[1];
          const tgt = (tag.match(/\bTarget="([^"]+)"/i) || [])[1];
          if (id && tgt) relTargets[id] = normPath(tgt);
        });
        const sheets = [];
        const shRe = /<sheet\b[^>]*>/gi;
        let shm;
        while ((shm = shRe.exec(workbookXml || '')) !== null) {
          const sName = xmlUnesc((shm[0].match(/\bname="([^"]+)"/i) || [])[1] || 'Sheet');
          const rid = (shm[0].match(/\br:id="([^"]+)"/i) || [])[1];
          const tgt = relTargets[rid];
          const xml = (tgt && lowerSheetMap[tgt]) || '';
          const sh = s5.makeSheet(sName, {});
          ensureSheetMeta(sh);
          const cRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/gi;
          let cm;
          while ((cm = cRe.exec(xml)) !== null) {
            const attrs = cm[1], body = cm[2] || '';
            const refM = attrs.match(/\br="([A-Z]+\d+)"/i);
            if (!refM) continue;
            const parsed = s5.parseCellRef(refM[1]);
            if (!parsed || parsed.row >= s5.TOTAL_ROWS || parsed.col >= s5.TOTAL_COLS) continue;
            const k = parsed.row + ',' + parsed.col;
            const tM = attrs.match(/\bt="([^"]+)"/i);
            const cType = tM ? tM[1] : '';
            const sM = attrs.match(/\bs="(\d+)"/i);
            if (sM) {
              const mappedFmt = xfFmtMap[Number(sM[1])];
              if (mappedFmt && mappedFmt !== 'general') sh.styles[k] = { numFmt: mappedFmt };
            }
            if (!body) continue;
            const fM = body.match(/<f\b[^>]*>([\s\S]*?)<\/f>/i);
            if (fM && fM[1].trim()) {
              sh.cells[k] = '=' + xmlUnesc(fM[1].trim());
              continue;
            }
            if (cType === 'inlineStr') {
              const tInline = body.match(/<t\b[^>]*>([\s\S]*?)<\/t>/i);
              sh.cells[k] = tInline ? xmlUnesc(tInline[1]) : '';
              continue;
            }
            const vM = body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/i);
            if (!vM) continue;
            const rawV = xmlUnesc(vM[1]);
            if (cType === 's') sh.cells[k] = ss[Number(rawV)] ?? '';
            else if (cType === 'b') sh.cells[k] = rawV === '1' ? 'TRUE' : 'FALSE';
            else sh.cells[k] = rawV;
          }
          const mcRe = /<mergeCell\b[^>]*ref="([A-Z]+\d+:[A-Z]+\d+)"/gi;
          let mcm;
          while ((mcm = mcRe.exec(xml)) !== null) {
            const [p1, p2] = mcm[1].split(':').map((x) => s5.parseCellRef(x));
            if (p1 && p2) sh.merges.push({ r1: Math.min(p1.row, p2.row), c1: Math.min(p1.col, p2.col), r2: Math.max(p1.row, p2.row), c2: Math.max(p1.col, p2.col) });
          }
          sheets.push(sh);
        }
        if (!sheets.length) sheets.push(s5.makeSheet('Sheet1', {}));
        return {
          id: 'wb_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          name: String(name || 'Imported Workbook').replace(/\.xlsx$/i, ''),
          updatedAt: Date.now(),
          activeSheetId: sheets[0].id,
          sheets,
        };
      }

      async function exportActiveWorkbookXlsx() {
        const s5 = getS5(), wb = s5?.activeWb();
        if (!wb || typeof JSZip === 'undefined') return;
        const pkg = buildXlsxPackage(wb);
        const zip = new JSZip();
        zip.file('[Content_Types].xml', pkg.contentTypesXml);
        zip.file('_rels/.rels', pkg.rootRelsXml);
        zip.file('xl/workbook.xml', pkg.workbookXml);
        zip.file('xl/_rels/workbook.xml.rels', pkg.workbookRelsXml);
        zip.file('xl/sharedStrings.xml', pkg.sharedStringsXml);
        zip.file('xl/styles.xml', pkg.stylesXml);
        pkg.sheetsXml.forEach((s) => zip.file(s.path, s.xml));
        const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        triggerDownload(blob, (wb.name || 'workbook').replace(/[^a-zA-Z0-9_-]+/g, '_') + '.xlsx');
      }

      async function importXlsxOrCsvFile(file) {
        const s5 = getS5();
        if (!file || !s5) return;
        if (/\.(csv|tsv)$/i.test(file.name)) {
          const isTsv = /\.tsv$/i.test(file.name);
          const text = await file.text();
          const rows = parseCsvRfc4180(text, isTsv ? '\t' : ',');
          const sh = s5.makeSheet(file.name.replace(/\.(csv|tsv)$/i, '').slice(0, 28) || (isTsv ? 'TSV' : 'CSV'), {});
          let droppedRows = 0, droppedCols = 0;
          rows.forEach((rArr, ri) => {
            if (ri >= s5.TOTAL_ROWS) { droppedRows++; return; }
            rArr.forEach((val, ci) => {
              if (ci >= s5.TOTAL_COLS) { droppedCols = Math.max(droppedCols, rArr.length - s5.TOTAL_COLS); return; }
              if (val !== '') sh.cells[ri + ',' + ci] = val;
            });
          });
          if ((droppedRows || droppedCols) && window.__sdsDialog && typeof window.__sdsDialog.alert === 'function') {
            window.__sdsDialog.alert('Imported with truncation: skipped ' + droppedRows + ' row(s) (> ' + s5.TOTAL_ROWS + ') and ' + droppedCols + ' col(s) (> ' + s5.TOTAL_COLS + ').');
          }
          const wb = { id: 'wb_' + Date.now(), name: file.name.replace(/\.(csv|tsv)$/i, ''), updatedAt: Date.now(), activeSheetId: sh.id, sheets: [sh] };
          const st = s5.getState();
          st.workbooks.unshift(wb); st.activeWbId = wb.id; st.undoStack = []; st.redoStack = [];
          s5.dbPut(wb).catch(() => {}); s5.renderWorkbookControls(); s5.recalcAndRender();
          return;
        }
        if (typeof JSZip === 'undefined') return;
        if (file.size > 30 * 1024 * 1024) { window.__sdsDialog.alert('File exceeds 30 MB compressed size limit.'); return; }
        let zip;
        try { zip = await JSZip.loadAsync(file); } catch (_) { window.__sdsDialog.alert('Could not open .xlsx file (corrupt archive).'); return; }
        const fileNames = Object.keys(zip.files || {});
        if (fileNames.length > 250) { window.__sdsDialog.alert('Archive contains too many entries (max 250).'); return; }
        let totalUncomp = 0;
        const MAX_TOTAL = 50 * 1024 * 1024, MAX_ENTRY = 20 * 1024 * 1024;
        const enc = typeof TextEncoder === 'function' ? new TextEncoder() : null;
        const readZipText = async (path) => {
          const lower = path.toLowerCase();
          const matchName = fileNames.find((n) => n.toLowerCase() === lower);
          const entry = matchName ? zip.file(matchName) : null;
          if (!entry) return '';
          const uSize = (entry._data && entry._data.uncompressedSize) || 0;
          if (uSize > MAX_ENTRY) throw new Error('Entry exceeds 20 MB safety limit');
          const txt = await entry.async('string');
          const bytesLen = enc ? enc.encode(txt).length : txt.length * 2;
          if (bytesLen > MAX_ENTRY) throw new Error('Entry exceeds 20 MB safety limit');
          totalUncomp += bytesLen;
          if (totalUncomp > MAX_TOTAL) throw new Error('Archive exceeds 50 MB safety limit');
          return txt;
        };
        try {
          const wbXml = await readZipText('xl/workbook.xml');
          const relsXml = await readZipText('xl/_rels/workbook.xml.rels');
          const ssXml = await readZipText('xl/sharedStrings.xml');
          const stXml = await readZipText('xl/styles.xml');
          const sheetMap = {};
          for (const fname of fileNames) {
            if (/^xl\/worksheets\/.+\.xml$/i.test(fname)) sheetMap[fname] = await readZipText(fname);
          }
          const wb = parseXlsxXmlToWorkbook(file.name, wbXml, relsXml, ssXml, stXml, sheetMap);
          const st = s5.getState();
          st.workbooks.unshift(wb); st.activeWbId = wb.id; st.undoStack = []; st.redoStack = [];
          s5.dbPut(wb).catch(() => {}); s5.renderWorkbookControls(); s5.recalcAndRender();
        } catch (err) {
          window.__sdsDialog.alert('Import blocked: ' + (err && err.message ? err.message : 'Invalid .xlsx'));
        }
      }

      // ===== 7. UTF-8 BOM CSV, JSON & Markdown Export =====
      function parseCsvRfc4180(txt, delimiter) {
        const delim = delimiter === '\t' ? '\t' : ',';
        const clean = String(txt || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n+$/, '');
        if (clean === '') return [];
        const rows = []; let row = [], cell = '', inQ = false;
        for (let i = 0; i < clean.length; i++) {
          const ch = clean[i];
          if (inQ) {
            if (ch === '"' && clean[i + 1] === '"') { cell += '"'; i++; }
            else if (ch === '"') inQ = false;
            else cell += ch;
          } else {
            if (ch === '"' && cell === '') inQ = true;
            else if (ch === delim) { row.push(cell); cell = ''; }
            else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
            else cell += ch;
          }
        }
        row.push(cell); rows.push(row);
        return rows;
      }

      function buildCsvBomString(sh) {
        const s5 = getS5();
        const comp = (s5 && s5.getState().computed[sh.id]) || {};
        const reg = getDataRegion(sh);
        const lines = [];
        for (let r = reg.r1; r <= reg.r2; r++) {
          if (isRowHidden(sh, r)) continue;
          const row = [];
          for (let c = reg.c1; c <= reg.c2; c++) {
            const k = r + ',' + c;
            const s = formatNumberWithStyle(comp[k], sh.styles && sh.styles[k]);
            row.push(/[,"\r\n]/.test(s) ? ('"' + s.replace(/"/g, '""') + '"') : s);
          }
          lines.push(row.join(','));
        }
        return '\uFEFF' + lines.join('\r\n');
      }

      function buildSheetJsonString(sh) {
        const s5 = getS5();
        const comp = (s5 && s5.getState().computed[sh.id]) || {};
        const reg = getDataRegion(sh);
        const headers = [];
        for (let c = reg.c1; c <= reg.c2; c++) headers.push(String(comp[reg.r1 + ',' + c] || s5.colIndexToLabel(c)));
        const out = [];
        for (let r = reg.r1 + 1; r <= reg.r2; r++) {
          if (isRowHidden(sh, r)) continue;
          const obj = {};
          for (let c = reg.c1; c <= reg.c2; c++) obj[headers[c - reg.c1]] = comp[r + ',' + c] ?? '';
          out.push(obj);
        }
        return JSON.stringify(out, null, 2);
      }

      function buildSheetMarkdownString(sh) {
        const s5 = getS5();
        const comp = (s5 && s5.getState().computed[sh.id]) || {};
        const reg = getDataRegion(sh);
        const escMd = (s) => String(s || '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
        const rows = [];
        for (let r = reg.r1; r <= reg.r2; r++) {
          if (isRowHidden(sh, r)) continue;
          const cells = [];
          for (let c = reg.c1; c <= reg.c2; c++) {
            cells.push(escMd(formatNumberWithStyle(comp[r + ',' + c], sh.styles && sh.styles[r + ',' + c])));
          }
          rows.push('| ' + cells.join(' | ') + ' |');
          if (r === reg.r1) rows.push('| ' + cells.map(() => '---').join(' | ') + ' |');
        }
        return rows.join('\n');
      }

      function triggerDownload(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = filename;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      }

      // ===== 8. PDF <-> Sheet Interop =====
      async function extractActivePdfToSheet() {
        const bridge = window.__studioBridge;
        const s5 = getS5();
        if (!bridge || !bridge.state || !bridge.state.pdfDoc || !s5) {
          window.__sdsDialog.alert('Load a PDF in PDF Studio first to extract tables into Sheet.');
          return;
        }
        const pdf = bridge.state.pdfDoc;
        const maxPages = Math.min(pdf.numPages || 0, 15);
        const cells = {};
        let outRow = 0;
        for (let p = 1; p <= maxPages; p++) {
          const page = await pdf.getPage(p);
          const tc = await page.getTextContent();
          const rowBuckets = new Map();
          (tc.items || []).forEach((it) => {
            const txt = (it.str || '').trim();
            if (!txt) return;
            const x = it.transform ? Math.round(it.transform[4]) : 0;
            const y = it.transform ? Math.round(it.transform[5] / 6) * 6 : 0;
            if (!rowBuckets.has(y)) rowBuckets.set(y, []);
            rowBuckets.get(y).push({ x, txt });
          });
          const ys = Array.from(rowBuckets.keys()).sort((a, b) => b - a);
          ys.forEach((y) => {
            const items = rowBuckets.get(y).sort((a, b) => a.x - b.x);
            const cols = [];
            let cur = '', lastX = null;
            items.forEach((it) => {
              if (lastX !== null && it.x - lastX > 32) { cols.push(cur.trim()); cur = it.txt; }
              else cur += (cur ? ' ' : '') + it.txt;
              lastX = it.x + it.txt.length * 4;
            });
            if (cur.trim()) cols.push(cur.trim());
            cols.forEach((v, ci) => { if (outRow < s5.TOTAL_ROWS && ci < s5.TOTAL_COLS) cells[outRow + ',' + ci] = v; });
            outRow++;
          });
        }
        window.__sdsV6S3?.setWorkspaceMode('sheet');
        await s5.initSheetOnce();
        const wb = s5.activeWb();
        const sh = s5.makeSheet('PDF Extract', cells);
        wb.sheets.push(sh); wb.activeSheetId = sh.id;
        s5.scheduleSave(); s5.renderWorkbookControls(); s5.recalcAndRender();
      }

      function toWinAnsiSafe(str) {
        return String(str == null ? '' : str)
          .replace(/[\u2013\u2014]/g, '-')
          .replace(/₹/g, 'Rs.').replace(/€/g, 'EUR ').replace(/£/g, 'GBP ')
          .replace(/[^\x20-\x7E]/g, '?');
      }

      async function exportSheetToPdfWithRepeatHeaders() {
        const s5 = getS5(), wb = s5?.activeWb(), sh = s5?.activeSheet();
        if (!wb || !sh || typeof PDFLib === 'undefined') { window.__sdsDialog.alert('PDF library unavailable.'); return; }
        const comp = s5.getState().computed[sh.id] || {};
        const reg = getDataRegion(sh);
        const colCount = Math.max(1, reg.c2 - reg.c1 + 1);
        const pdfDoc = await PDFLib.PDFDocument.create();
        const font = await pdfDoc.embedFont(PDFLib.StandardFonts.Helvetica);
        const fontBold = await pdfDoc.embedFont(PDFLib.StandardFonts.HelveticaBold);
        const pageW = colCount > 6 ? 842 : 595, pageH = colCount > 6 ? 595 : 842;
        const margin = 36, availW = pageW - margin * 2;
        const colW = availW / colCount, rowH = 20;

        const fitCellText = (raw, fnt, sz, maxW) => {
          let s = toWinAnsiSafe(raw);
          while (s.length > 1 && fnt.widthOfTextAtSize(s, sz) > maxW) s = s.slice(0, -1);
          return s;
        };
        const drawHeaderRow = (page, y) => {
          page.drawRectangle({ x: margin, y: y - rowH, width: availW, height: rowH, color: PDFLib.rgb(0.93, 0.95, 1) });
          for (let c = reg.c1; c <= reg.c2; c++) {
            const x = margin + (c - reg.c1) * colW;
            const txt = fitCellText(formatNumberWithStyle(comp[reg.r1 + ',' + c], sh.styles && sh.styles[reg.r1 + ',' + c]), fontBold, 8.5, Math.max(12, colW - 8));
            page.drawRectangle({ x, y: y - rowH, width: colW, height: rowH, borderColor: PDFLib.rgb(0.75, 0.8, 0.88), borderWidth: 0.5 });
            page.drawText(txt, { x: x + 4, y: y - 14, size: 8.5, font: fontBold, color: PDFLib.rgb(0.06, 0.09, 0.16) });
          }
          return y - rowH;
        };

        let page = pdfDoc.addPage([pageW, pageH]);
        page.drawText(toWinAnsiSafe(wb.name + ' - ' + sh.name), { x: margin, y: pageH - 26, size: 12, font: fontBold, color: PDFLib.rgb(0.06, 0.09, 0.16) });
        let y = drawHeaderRow(page, pageH - 36);

        for (let r = reg.r1 + 1; r <= reg.r2; r++) {
          if (isRowHidden(sh, r)) continue;
          if (y - rowH < margin) {
            page = pdfDoc.addPage([pageW, pageH]);
            y = drawHeaderRow(page, pageH - margin);
          }
          for (let c = reg.c1; c <= reg.c2; c++) {
            const x = margin + (c - reg.c1) * colW;
            const k = r + ',' + c;
            const txt = fitCellText(formatNumberWithStyle(comp[k], sh.styles && sh.styles[k]), font, 8, Math.max(12, colW - 8));
            page.drawRectangle({ x, y: y - rowH, width: colW, height: rowH, borderColor: PDFLib.rgb(0.85, 0.88, 0.92), borderWidth: 0.4 });
            page.drawText(txt, { x: x + 4, y: y - 14, size: 8, font, color: PDFLib.rgb(0.1, 0.13, 0.2) });
          }
          y -= rowH;
        }

        const bytes = await pdfDoc.save();
        const fname = (wb.name || 'sheet').replace(/[^a-zA-Z0-9_-]+/g, '_') + '.pdf';
        if (window.__studioBridge && typeof window.__studioBridge.addUploadedPdfFiles === 'function') {
          const file = new File([bytes], fname, { type: 'application/pdf' });
          window.__sdsV6S3?.setWorkspaceMode('pdf');
          await window.__studioBridge.addUploadedPdfFiles([file]);
        } else {
          triggerDownload(new Blob([bytes], { type: 'application/pdf' }), fname);
        }
      }

      // ===== 9. Wire All S6 UI Controls =====
      const bind = (id, fn) => { const el = byId(id); if (el) el.addEventListener('click', fn); };
      if (byId('s6NumFmtSelect')) byId('s6NumFmtSelect').addEventListener('change', (e) => {
        const fmt = e.target.value;
        applyStyleToSelection((st) => { st.numFmt = fmt; });
      });
      bind('s6DecIncBtn', () => applyStyleToSelection((st) => { st.decimals = Math.min(6, (typeof st.decimals === 'number' ? st.decimals : 2) + 1); }));
      bind('s6DecDecBtn', () => applyStyleToSelection((st) => { st.decimals = Math.max(0, (typeof st.decimals === 'number' ? st.decimals : 2) - 1); }));
      bind('s6BoldBtn', () => applyStyleToSelection((st) => { st.bold = !st.bold; }));
      bind('s6ItalicBtn', () => applyStyleToSelection((st) => { st.italic = !st.italic; }));
      bind('s6UnderlineBtn', () => applyStyleToSelection((st) => { st.underline = !st.underline; }));
      if (byId('s6TextColorInput')) byId('s6TextColorInput').addEventListener('input', (e) => applyStyleToSelection((st) => { st.color = e.target.value; }));
      if (byId('s6FillColorInput')) byId('s6FillColorInput').addEventListener('input', (e) => applyStyleToSelection((st) => { st.bg = e.target.value; }));
      bind('s6AlignLBtn', () => applyStyleToSelection((st) => { st.align = 'left'; }));
      bind('s6AlignCBtn', () => applyStyleToSelection((st) => { st.align = 'center'; }));
      bind('s6AlignRBtn', () => applyStyleToSelection((st) => { st.align = 'right'; }));
      bind('s6VAlignBtn', () => applyStyleToSelection((st) => {
        st.valign = st.valign === 'top' ? 'mid' : (st.valign === 'mid' ? 'bot' : 'top');
      }));
      bind('s6WrapBtn', () => applyStyleToSelection((st) => { st.wrap = !st.wrap; }));
      if (byId('s6BorderSelect')) byId('s6BorderSelect').addEventListener('change', (e) => {
        const v = e.target.value; e.target.value = '';
        if (!v) return;
        applyStyleToSelection((st, r, c, b) => {
          delete st.border; delete st.bTop; delete st.bBot; delete st.bLeft; delete st.bRight;
          if (v === 'all' || v === 'bottom') st.border = v;
          else if (v === 'outer') {
            st.border = 'outer';
            st.bTop = r === b.r1; st.bBot = r === b.r2; st.bLeft = c === b.c1; st.bRight = c === b.c2;
          }
        });
      });
      bind('s6MergeBtn', () => {
        const s5 = getS5(), sh = s5?.activeSheet();
        if (!sh) return;
        ensureSheetMeta(sh);
        const b = getSelBounds();
        s5.pushUndoSnapshot();
        const existingIdx = sh.merges.findIndex((m) => !(m.r2 < b.r1 || m.r1 > b.r2 || m.c2 < b.c1 || m.c1 > b.c2));
        if (existingIdx >= 0) {
          sh.merges.splice(existingIdx, 1);
        } else if (b.r2 > b.r1 || b.c2 > b.c1) {
          sh.merges.push({ r1: b.r1, c1: b.c1, r2: b.r2, c2: b.c2 });
        }
        s5.scheduleSave(); s5.renderVirtualGrid();
      });
      bind('s6ClearFmtBtn', () => {
        const s5 = getS5(), sh = s5?.activeSheet();
        if (!sh) return;
        ensureSheetMeta(sh);
        s5.pushUndoSnapshot();
        const b = getSelBounds();
        for (let r = b.r1; r <= b.r2; r++) for (let c = b.c1; c <= b.c2; c++) delete sh.styles[r + ',' + c];
        s5.scheduleSave(); s5.renderVirtualGrid();
      });
      bind('s6CheckboxBtn', () => applyStyleToSelection((st) => { st.checkbox = !st.checkbox; }));

      // Notes modal
      bind('s6NoteBtn', () => {
        const s5 = getS5(), sh = s5?.activeSheet(); if (!sh) return;
        ensureSheetMeta(sh);
        const sel = s5.getState().sel, k = sel.r1 + ',' + sel.c1;
        if (byId('s6NoteTitle')) byId('s6NoteTitle').textContent = 'Note for ' + s5.colIndexToLabel(sel.c1) + (sel.r1 + 1);
        if (byId('s6NoteTextarea')) byId('s6NoteTextarea').value = sh.notes[k] || '';
        byId('s6NoteModal')?.classList.remove('hidden');
      });
      bind('s6NoteCloseBtn', () => byId('s6NoteModal')?.classList.add('hidden'));
      bind('s6NoteSaveBtn', () => {
        const s5 = getS5(), sh = s5?.activeSheet(); if (!sh) return;
        ensureSheetMeta(sh);
        const sel = s5.getState().sel, k = sel.r1 + ',' + sel.c1;
        const txt = (byId('s6NoteTextarea')?.value || '').trim();
        s5.pushUndoSnapshot();
        if (txt) sh.notes[k] = txt; else delete sh.notes[k];
        byId('s6NoteModal')?.classList.add('hidden');
        s5.scheduleSave(); s5.renderVirtualGrid();
      });
      bind('s6NoteDelBtn', () => {
        const s5 = getS5(), sh = s5?.activeSheet(); if (!sh) return;
        ensureSheetMeta(sh);
        const sel = s5.getState().sel;
        s5.pushUndoSnapshot(); delete sh.notes[sel.r1 + ',' + sel.c1];
        byId('s6NoteModal')?.classList.add('hidden');
        s5.scheduleSave(); s5.renderVirtualGrid();
      });

      // Dropdown Validation modal & cell picker
      bind('s6ValidationBtn', () => {
        const s5 = getS5(), sh = s5?.activeSheet(); if (!sh) return;
        ensureSheetMeta(sh);
        const sel = s5.getState().sel;
        if (byId('s6ValInput')) byId('s6ValInput').value = sh.validations[sel.r1 + ',' + sel.c1] || '';
        byId('s6ValidationModal')?.classList.remove('hidden');
      });
      bind('s6ValCloseBtn', () => byId('s6ValidationModal')?.classList.add('hidden'));
      bind('s6ValSaveBtn', () => {
        const s5 = getS5(), sh = s5?.activeSheet(); if (!sh) return;
        ensureSheetMeta(sh);
        const b = getSelBounds(), rule = (byId('s6ValInput')?.value || '').trim();
        s5.pushUndoSnapshot();
        for (let r = b.r1; r <= b.r2; r++) for (let c = b.c1; c <= b.c2; c++) {
          if (rule) sh.validations[r + ',' + c] = rule; else delete sh.validations[r + ',' + c];
        }
        byId('s6ValidationModal')?.classList.add('hidden');
        s5.scheduleSave(); s5.renderVirtualGrid();
      });
      bind('s6ValClearBtn', () => {
        const s5 = getS5(), sh = s5?.activeSheet(); if (!sh) return;
        ensureSheetMeta(sh);
        const b = getSelBounds();
        s5.pushUndoSnapshot();
        for (let r = b.r1; r <= b.r2; r++) for (let c = b.c1; c <= b.c2; c++) delete sh.validations[r + ',' + c];
        byId('s6ValidationModal')?.classList.add('hidden');
        s5.scheduleSave(); s5.renderVirtualGrid();
      });
      function openValidationDropdownForCell(r, c) {
        const dd = byId('s6DropdownOverlay'), s5 = getS5(), sh = s5?.activeSheet();
        if (!dd || !sh) return false;
        const k = r + ',' + c;
        if (!sh.validations || !sh.validations[k]) return false;
        const opts = resolveValidationOptions(sh, sh.validations[k]);
        if (!opts.length) return false;
        const { colLeft, rowTop } = s5.computeOffsets(sh);
        const scroller = byId('s5GridScroll');
        dd.innerHTML = '<option value="">— Select —</option>' + opts.map((o) => `<option value="${xmlEsc(o)}">${xmlEsc(o)}</option>`).join('');
        dd.value = sh.cells[k] || '';
        dd.style.left = ((sh.freezeCol && c === 0 && scroller) ? scroller.scrollLeft + 48 : colLeft[c]) + 'px';
        dd.style.top = ((sh.freezeRow && r === 0 && scroller) ? scroller.scrollTop + 26 : rowTop[r]) + 'px';
        dd.style.width = Math.max(96, s5.getColW(sh, c)) + 'px';
        dd.style.height = Math.max(28, s5.getRowH(sh, r)) + 'px';
        dd.classList.remove('hidden');
        dd.onchange = () => { s5.setCellValue(r, c, dd.value); dd.classList.add('hidden'); };
        dd.onblur = () => dd.classList.add('hidden');
        try { dd.focus(); } catch (_) {}
        return true;
      }
      window.__sdsOpenValDropdown = openValidationDropdownForCell;
      let _s6LastValTap = null;
      if (byId('s5GridScroll')) {
        byId('s5GridScroll').addEventListener('dblclick', (e) => {
          const cell = e.target.closest ? e.target.closest('.s5-cell') : null;
          if (!cell) return;
          const r = Number(cell.dataset.r), c = Number(cell.dataset.c);
          if (openValidationDropdownForCell(r, c)) {
            e.stopImmediatePropagation();
            e.preventDefault();
          }
        }, true);
        byId('s5GridScroll').addEventListener('click', (e) => {
          const dd = byId('s6DropdownOverlay'), s5 = getS5(), sh = s5?.activeSheet();
          if (!dd || !sh) return;
          if (e.target === dd) return;
          if (e.shiftKey || (s5.S && s5.S._didDragSel)) { dd.classList.add('hidden'); _s6LastValTap = null; return; }
          const isBadge = Boolean(e.target.closest && e.target.closest('.s6-dd-badge'));
          const cell = e.target.closest ? e.target.closest('.s5-cell') : null;
          if (!cell) { dd.classList.add('hidden'); _s6LastValTap = null; return; }
          const r = Number(cell.dataset.r), c = Number(cell.dataset.c), k = r + ',' + c;
          const now = Date.now();
          const isDbl = isBadge || Boolean(_s6LastValTap && _s6LastValTap.r === r && _s6LastValTap.c === c && (now - _s6LastValTap.t) <= 450);
          if (sh.validations && sh.validations[k]) {
            if (!isDbl) {
              _s6LastValTap = { r, c, t: now };
              dd.classList.add('hidden');
              return;
            }
            _s6LastValTap = null;
            if (openValidationDropdownForCell(r, c)) return;
          }
          _s6LastValTap = null;
          dd.classList.add('hidden');
        });
      }

      // Multi-Col Sort modal
      bind('s6SortBtn', () => {
        const s5 = getS5(), sh = s5?.activeSheet(); if (!sh) return;
        const reg = getDataRegion(sh);
        const optsHtml = (allowNone) => (allowNone ? '<option value="-1">(None)</option>' : '') +
          Array.from({ length: reg.c2 - reg.c1 + 1 }, (_, i) => {
            const c = reg.c1 + i;
            const hdr = sh.cells[reg.r1 + ',' + c] || '';
            return `<option value="${c}">Col ${s5.colIndexToLabel(c)}${hdr ? ' (' + xmlEsc(String(hdr).slice(0, 14)) + ')' : ''}</option>`;
          }).join('');
        if (byId('s6SortCol1')) byId('s6SortCol1').innerHTML = optsHtml(false);
        if (byId('s6SortCol2')) byId('s6SortCol2').innerHTML = optsHtml(true);
        if (byId('s6SortCol3')) byId('s6SortCol3').innerHTML = optsHtml(true);
        byId('s6SortModal')?.classList.remove('hidden');
      });
      bind('s6SortCloseBtn', () => byId('s6SortModal')?.classList.add('hidden'));
      bind('s6SortCancelBtn', () => byId('s6SortModal')?.classList.add('hidden'));
      bind('s6SortApplyBtn', () => {
        const s5 = getS5(), sh = s5?.activeSheet(); if (!sh) return;
        const reg = getDataRegion(sh);
        const keys = [
          { col: Number(byId('s6SortCol1')?.value ?? -1), dir: byId('s6SortDir1')?.value || 'asc' },
          { col: Number(byId('s6SortCol2')?.value ?? -1), dir: byId('s6SortDir2')?.value || 'asc' },
          { col: Number(byId('s6SortCol3')?.value ?? -1), dir: byId('s6SortDir3')?.value || 'asc' },
        ];
        s5.pushUndoSnapshot();
        sortSheetRegion(sh, reg, keys, Boolean(byId('s6SortHasHeader')?.checked));
        byId('s6SortModal')?.classList.add('hidden');
        s5.scheduleSave(); s5.recalcAndRender();
      });

      // Auto-Filter
      bind('s6FilterToggleBtn', () => {
        const s5 = getS5(), sh = s5?.activeSheet(); if (!sh) return;
        ensureSheetMeta(sh);
        sh.filters.enabled = !sh.filters.enabled;
        if (!sh.filters.enabled) sh.filters.rules = {};
        byId('s6FilterToggleBtn')?.classList.toggle('is-active', sh.filters.enabled);
        s5.scheduleSave(); s5.renderVirtualGrid();
      });
      bind('s6FilterCloseBtn', () => byId('s6FilterModal')?.classList.add('hidden'));
      bind('s6FilterAllBtn', () => {
        document.querySelectorAll('#s6FilterChecklist input[type="checkbox"]').forEach((c) => { c.checked = true; filterSelectedSet.add(c.value); });
      });
      bind('s6FilterNoneBtn', () => {
        document.querySelectorAll('#s6FilterChecklist input[type="checkbox"]').forEach((c) => { c.checked = false; filterSelectedSet.delete(c.value); });
      });
      bind('s6FilterClearColBtn', () => {
        const s5 = getS5(), sh = s5?.activeSheet(); if (!sh || activeFilterCol < 0) return;
        delete sh.filters.rules[String(activeFilterCol)];
        byId('s6FilterModal')?.classList.add('hidden');
        s5.scheduleSave(); s5.renderVirtualGrid();
      });
      bind('s6FilterApplyBtn', () => {
        const s5 = getS5(), sh = s5?.activeSheet(); if (!sh || activeFilterCol < 0) return;
        const selected = filterAllVals.filter((v) => filterSelectedSet.has(v));
        if (selected.length === filterAllVals.length) delete sh.filters.rules[String(activeFilterCol)];
        else sh.filters.rules[String(activeFilterCol)] = selected;
        byId('s6FilterModal')?.classList.add('hidden');
        s5.scheduleSave(); s5.renderVirtualGrid();
      });

      // Go To Special
      bind('s6GoToSpecBtn', () => { if (byId('s6GtsResult')) byId('s6GtsResult').textContent = ''; byId('s6GoToSpecialModal')?.classList.remove('hidden'); });
      bind('s6GtsCloseBtn', () => byId('s6GoToSpecialModal')?.classList.add('hidden'));
      document.querySelectorAll('#s6GoToSpecialModal [data-gts]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const s5 = getS5(), sh = s5?.activeSheet(); if (!sh) return;
          ensureSheetMeta(sh);
          const reg = getDataRegion(sh), comp = s5.getState().computed[sh.id] || {};
          const mode = btn.dataset.gts, hits = [];
          for (let r = reg.r1; r <= reg.r2; r++) {
            for (let c = reg.c1; c <= reg.c2; c++) {
              const k = r + ',' + c, raw = sh.cells[k], val = comp[k];
              const isF = typeof raw === 'string' && raw.startsWith('=');
              const isE = typeof val === 'string' && /^#(?:DIV\/0!|VALUE!|REF!|NAME\?|N\/A|NUM!|CYCLE!)$/.test(val);
              if ((mode === 'formulas' && isF) ||
                  (mode === 'constants' && raw !== undefined && raw !== '' && !isF) ||
                  (mode === 'blanks' && (raw === undefined || raw === '')) ||
                  (mode === 'errors' && isE) ||
                  (mode === 'notes' && Boolean(sh.notes[k]))) {
                hits.push({ r, c });
              }
            }
          }
          if (hits.length) s5.moveSelection(hits[0].r, hits[0].c, false);
          if (byId('s6GtsResult')) byId('s6GtsResult').textContent = hits.length
            ? `Found ${hits.length} matching cell(s). Jumped to ${s5.colIndexToLabel(hits[0].c)}${hits[0].r + 1}.`
            : 'No matching cells found in data region.';
        });
      });

      // Data Cleaners
      if (byId('s6CleanSelect')) byId('s6CleanSelect').addEventListener('change', (e) => {
        const mode = e.target.value; e.target.value = '';
        const s5 = getS5(), sh = s5?.activeSheet(); if (!mode || !sh) return;
        const reg = getDataRegion(sh);
        s5.pushUndoSnapshot();
        if (mode === 'dedup') {
          ensureSheetMeta(sh);
          const seen = new Set(), kept = [];
          for (let r = reg.r1; r <= reg.r2; r++) {
            const sig = [], snap = { cells: {}, styles: {}, notes: {}, vals: {} };
            for (let c = reg.c1; c <= reg.c2; c++) {
              const k = r + ',' + c;
              const v = sh.cells[k] ?? '';
              sig.push(String(v));
              if (sh.cells[k] !== undefined) snap.cells[c] = sh.cells[k];
              if (sh.styles[k] !== undefined) snap.styles[c] = sh.styles[k];
              if (sh.notes[k] !== undefined) snap.notes[c] = sh.notes[k];
              if (sh.validations[k] !== undefined) snap.vals[c] = sh.validations[k];
            }
            const key = sig.join('\u0001');
            if (!seen.has(key)) { seen.add(key); kept.push(snap); }
          }
          for (let r = reg.r1; r <= reg.r2; r++) {
            const snap = kept[r - reg.r1];
            for (let c = reg.c1; c <= reg.c2; c++) {
              const k = r + ',' + c;
              if (snap && snap.cells[c] !== undefined) sh.cells[k] = snap.cells[c]; else delete sh.cells[k];
              if (snap && snap.styles[c] !== undefined) sh.styles[k] = snap.styles[c]; else delete sh.styles[k];
              if (snap && snap.notes[c] !== undefined) sh.notes[k] = snap.notes[c]; else delete sh.notes[k];
              if (snap && snap.vals[c] !== undefined) sh.validations[k] = snap.vals[c]; else delete sh.validations[k];
            }
          }
        } else {
          for (let r = reg.r1; r <= reg.r2; r++) {
            for (let c = reg.c1; c <= reg.c2; c++) {
              const k = r + ',' + c, raw = sh.cells[k];
              if (typeof raw !== 'string' || raw.startsWith('=')) continue;
              if (mode === 'trim') sh.cells[k] = raw.trim().replace(/\s+/g, ' ');
              else if (mode === 'upper') sh.cells[k] = raw.toUpperCase();
              else if (mode === 'lower') sh.cells[k] = raw.toLowerCase();
              else if (mode === 'title') sh.cells[k] = raw.toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase());
            }
          }
        }
        s5.scheduleSave(); s5.recalcAndRender();
      });

      // SVG Chart modal & dock
      let lastChartSvg = '';
      bind('s6ChartBtn', () => byId('s6ChartModal')?.classList.remove('hidden'));
      bind('s6ChartCloseBtn', () => byId('s6ChartModal')?.classList.add('hidden'));
      bind('s6ChartCancelBtn', () => byId('s6ChartModal')?.classList.add('hidden'));
      bind('s6ChartCreateBtn', () => {
        const s5 = getS5(), sh = s5?.activeSheet(); if (!sh) return;
        const reg = getDataRegion(sh);
        const title = (byId('s6ChartTitleInput')?.value || 'Chart').trim();
        const type = byId('s6ChartTypeSelect')?.value || 'column';
        lastChartSvg = buildSvgChart(sh, reg, type, title);
        if (byId('s6ChartDockTitle')) byId('s6ChartDockTitle').textContent = title;
        if (byId('s6ChartSvgHost')) byId('s6ChartSvgHost').innerHTML = lastChartSvg;
        byId('s6ChartModal')?.classList.add('hidden');
        byId('s6ChartDock')?.classList.remove('hidden');
      });
      bind('s6ChartDockCloseBtn', () => byId('s6ChartDock')?.classList.add('hidden'));
      bind('s6ChartDownloadSvgBtn', () => {
        if (!lastChartSvg) return;
        triggerDownload(new Blob([lastChartSvg], { type: 'image/svg+xml' }), 'sheet_chart.svg');
      });

      // Import / Export / PDF Interop buttons
      bind('s6ImportBtn', () => byId('s6ImportFileInput')?.click());
      if (byId('s6ImportFileInput')) byId('s6ImportFileInput').addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) importXlsxOrCsvFile(f);
      });
      bind('s6ExportXlsxBtn', exportActiveWorkbookXlsx);
      bind('s6ExportCsvBtn', () => {
        const s5 = getS5(), sh = s5?.activeSheet(); if (!sh) return;
        triggerDownload(new Blob([buildCsvBomString(sh)], { type: 'text/csv;charset=utf-8' }), (sh.name || 'sheet') + '.csv');
      });
      bind('s6ExportMoreBtn', () => byId('s6ExportMoreModal')?.classList.remove('hidden'));
      bind('s6ExpMoreCloseBtn', () => byId('s6ExportMoreModal')?.classList.add('hidden'));
      bind('s6ExportJsonBtn', () => {
        const s5 = getS5(), sh = s5?.activeSheet(); if (!sh) return;
        triggerDownload(new Blob([buildSheetJsonString(sh)], { type: 'application/json' }), (sh.name || 'sheet') + '.json');
        byId('s6ExportMoreModal')?.classList.add('hidden');
      });
      bind('s6ExportMdBtn', () => {
        const s5 = getS5(), sh = s5?.activeSheet(); if (!sh) return;
        triggerDownload(new Blob([buildSheetMarkdownString(sh)], { type: 'text/markdown' }), (sh.name || 'sheet') + '.md');
        byId('s6ExportMoreModal')?.classList.add('hidden');
      });
      bind('s6PdfToSheetBtn', extractActivePdfToSheet);
      bind('s6SheetToPdfBtn', exportSheetToPdfWithRepeatHeaders);

      // Register Ctrl+K Palette Commands
      window.__sdsExtraCommands = (window.__sdsExtraCommands || []).concat([
        { label: 'Sheet: Import .xlsx or .csv', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); byId('s6ImportBtn')?.click(); } },
        { label: 'Sheet: Export Workbook as .xlsx', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); exportActiveWorkbookXlsx(); } },
        { label: 'Sheet: Export Sheet as UTF-8 BOM .csv', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); byId('s6ExportCsvBtn')?.click(); } },
        { label: 'Sheet: Create SVG Chart from Selection', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); byId('s6ChartBtn')?.click(); } },
        { label: 'PDF → Extract Active PDF Table to Sheet', run: extractActivePdfToSheet },
        { label: 'Sheet → Export to PDF (Repeating Headers)', run: exportSheetToPdfWithRepeatHeaders },
      ]);

      window.__sdsV6S6 = {
        version: 'v6.0-S6-B6',
        formatIndianInr,
        formatNumberWithStyle,
        isRowHidden,
        decorateCell,
        sortSheetRegion,
        buildSvgChart,
        buildXlsxPackage,
        parseXlsxXmlToWorkbook,
        parseCsvRfc4180,
        buildCsvBomString,
        buildSheetJsonString,
        buildSheetMarkdownString,
        toWinAnsiSafe,
      };
    })();
;

/* --- [block 19] id="s10SheetPowerScript" --- */
;
/* ===== v6 Sprint S10 Excel Lookups, Financial/Stats/Regex, Auditing & Cleaning Pure Core (B10 Hardened) ===== */
(function (root) {
  'use strict';

  const EXCEL_ERRORS = new Set(['#DIV/0!', '#VALUE!', '#REF!', '#NAME?', '#N/A', '#NUM!', '#CYCLE!']);
  const isErr = (v) => typeof v === 'string' && EXCEL_ERRORS.has(v);

  function toNum(v) {
    if (v === null || v === undefined || v === '') return 0;
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    const n = Number(String(v).trim());
    return Number.isFinite(n) ? n : NaN;
  }

  function toStr(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    return String(v);
  }

  // B10-11: Excel-compliant boolean parser (never treats string "FALSE" as true)
  function toBoolSafe(v) {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number') return v !== 0;
    if (typeof v === 'string') {
      const s = v.trim().toLowerCase();
      if (s === 'true') return true;
      if (s === 'false') return false;
      const n = Number(s);
      if (s !== '' && Number.isFinite(n)) return n !== 0;
    }
    return NaN;
  }

  function valsEqualExcel(a, b) {
    if (typeof a === 'number' && typeof b === 'number') return a === b;
    if (typeof a === 'boolean' && typeof b === 'boolean') return a === b;
    return toStr(a).toLowerCase() === toStr(b).toLowerCase();
  }

  function cmpExcel(a, b) {
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    const sa = toStr(a).toLowerCase(), sb = toStr(b).toLowerCase();
    return sa < sb ? -1 : (sa > sb ? 1 : 0);
  }

  function to2D(v) {
    if (v && v.__range) {
      const mat = [];
      for (let r = 0; r < v.rows; r++) {
        mat.push(v.values.slice(r * v.cols, (r + 1) * v.cols));
      }
      return mat;
    }
    return [[v]];
  }

  function wildcardMatch(val, pattern) {
    const p = String(pattern);
    if (!p.includes('*') && !p.includes('?')) return toStr(val).toLowerCase() === p.toLowerCase();
    if (p.length > 200) return false;
    const rx = new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
    return rx.test(toStr(val));
  }

  // B10-3: ReDoS nested/catastrophic quantifier guard
  function isUnsafeRegex(pat) {
    if (typeof pat !== 'string' || pat.length > 200) return true;
    // Reject nested quantifiers like (a+)+, (a*)*, (a|aa)+, ([a-z]+){2,}
    if (/\([^)]*[+*?][^)]*\)\s*[+*{]/.test(pat)) return true;
    if (/\([^)]*\|[^)]*\)\s*[+*{]/.test(pat)) return true;
    if (/[+*]{2,}|\{\d+,\s*\d*\}\s*[+*{]/.test(pat)) return true;
    return false;
  }

  // B10-15: Split range ref on ':' outside single quotes
  function splitRangeOutsideQuotes(refText) {
    let inQ = false;
    for (let i = 0; i < refText.length; i++) {
      const ch = refText[i];
      if (ch === "'") {
        if (inQ && refText[i + 1] === "'") { i++; continue; }
        inQ = !inQ;
      } else if (ch === ':' && !inQ) {
        return [refText.slice(0, i).trim(), refText.slice(i + 1).trim()];
      }
    }
    return null;
  }

  function indirectResolve(refText, ev, ctx, seenSet) {
    if (!refText || refText.length > 120) return '#REF!';
    const split = splitRangeOutsideQuotes(refText);
    if (split) {
      const p1 = ctx.parseCellRef(split[0]);
      const p2 = ctx.parseCellRef(split[1]);
      if (!p1 || !p2) return '#REF!';
      if (p1.sheet && p2.sheet && p1.sheet.toLowerCase() !== p2.sheet.toLowerCase()) return '#REF!';
      const shName = p1.sheet || p2.sheet || ctx.curSheet;
      const r1 = Math.min(p1.row, p2.row), r2 = Math.max(p1.row, p2.row);
      const c1 = Math.min(p1.col, p2.col), c2 = Math.max(p1.col, p2.col);
      if ((r2 - r1 + 1) * (c2 - c1 + 1) > 10000) return '#REF!';
      const values = [];
      for (let r = r1; r <= r2; r++) {
        for (let c = c1; c <= c2; c++) values.push(ctx.evalCell(shName, r, c));
      }
      return { __range: true, sheet: shName, r1, c1, r2, c2, values, rows: r2 - r1 + 1, cols: c2 - c1 + 1 };
    }
    const cell = ctx.parseCellRef(refText);
    if (cell) return ctx.evalCell(cell.sheet || ctx.curSheet, cell.row, cell.col);
    // B10-4: Cycle-safe workbook Named Range lookup
    const lk = refText.toLowerCase();
    const nr = ctx.wb && ctx.wb.namedRanges && ctx.wb.namedRanges[lk];
    if (nr && nr.ref) {
      const seen = seenSet || new Set();
      if (seen.has(lk)) return '#CYCLE!';
      const nextSeen = new Set(seen);
      nextSeen.add(lk);
      return indirectResolve(String(nr.ref).trim(), ev, ctx, nextSeen);
    }
    return '#REF!';
  }

  // ===== 1. Lookup & Reference Functions =====
  const S10_FUNCS = {
    VLOOKUP: (args, ev) => {
      if (args.length < 3) return '#VALUE!';
      const key = ev(args[0]); if (isErr(key)) return key;
      const tbl = ev(args[1]); if (isErr(tbl)) return tbl;
      const colRaw = ev(args[2]); if (isErr(colRaw)) return colRaw;
      const colIdx = Math.trunc(toNum(colRaw));
      if (Number.isNaN(colIdx) || colIdx < 1) return '#VALUE!';
      let approx = true;
      if (args[3] && args[3].type !== 'Empty') {
        const aRaw = ev(args[3]); if (isErr(aRaw)) return aRaw;
        const b = toBoolSafe(aRaw);
        if (Number.isNaN(b)) return '#VALUE!';
        approx = b;
      }
      const mat = to2D(tbl);
      if (colIdx > (mat[0] ? mat[0].length : 0)) return '#REF!';
      if (!approx) {
        for (let r = 0; r < mat.length; r++) {
          const cell = mat[r][0];
          if (typeof key === 'string' && (key.includes('*') || key.includes('?'))) {
            if (wildcardMatch(cell, key)) return mat[r][colIdx - 1];
          } else if (valsEqualExcel(cell, key)) {
            return mat[r][colIdx - 1];
          }
        }
        return '#N/A';
      }
      let best = -1;
      for (let r = 0; r < mat.length; r++) {
        const cell = mat[r][0];
        if (cell === '' || cell === null || isErr(cell)) continue;
        if (typeof cell === typeof key) {
          if (cmpExcel(cell, key) <= 0) best = r;
          else break;
        }
      }
      return best >= 0 ? mat[best][colIdx - 1] : '#N/A';
    },

    HLOOKUP: (args, ev) => {
      if (args.length < 3) return '#VALUE!';
      const key = ev(args[0]); if (isErr(key)) return key;
      const tbl = ev(args[1]); if (isErr(tbl)) return tbl;
      const rowRaw = ev(args[2]); if (isErr(rowRaw)) return rowRaw;
      const rowIdx = Math.trunc(toNum(rowRaw));
      if (Number.isNaN(rowIdx) || rowIdx < 1) return '#VALUE!';
      let approx = true;
      if (args[3] && args[3].type !== 'Empty') {
        const aRaw = ev(args[3]); if (isErr(aRaw)) return aRaw;
        const b = toBoolSafe(aRaw);
        if (Number.isNaN(b)) return '#VALUE!';
        approx = b;
      }
      const mat = to2D(tbl);
      if (rowIdx > mat.length) return '#REF!';
      const hdr = mat[0] || [];
      if (!approx) {
        for (let c = 0; c < hdr.length; c++) {
          if (valsEqualExcel(hdr[c], key)) return mat[rowIdx - 1][c];
        }
        return '#N/A';
      }
      let best = -1;
      for (let c = 0; c < hdr.length; c++) {
        if (hdr[c] === '' || hdr[c] === null || isErr(hdr[c]) || typeof hdr[c] !== typeof key) continue;
        if (cmpExcel(hdr[c], key) <= 0) best = c;
        else break;
      }
      return best >= 0 ? mat[rowIdx - 1][best] : '#N/A';
    },

    // B10-8: 1-row horizontal range + empty 3rd arg handling + error propagation
    INDEX: (args, ev) => {
      if (args.length < 2) return '#VALUE!';
      const arr = ev(args[0]); if (isErr(arr)) return arr;
      const mat = to2D(arr);
      const rArg = ev(args[1]); if (isErr(rArg)) return rArg;
      let r = Math.trunc(toNum(rArg));
      const hasColArg = !!(args[2] && args[2].type !== 'Empty');
      let c = 1;
      if (hasColArg) {
        const cArg = ev(args[2]); if (isErr(cArg)) return cArg;
        c = Math.trunc(toNum(cArg));
      } else if (mat.length === 1 && (mat[0] ? mat[0].length : 0) > 1) {
        c = r;
        r = 1;
      }
      if (Number.isNaN(r) || Number.isNaN(c) || r < 0 || c < 0) return '#VALUE!';
      if (r === 0 && c >= 1) {
        if (c > (mat[0] ? mat[0].length : 0)) return '#REF!';
        return { __range: true, values: mat.map((row) => row[c - 1]), rows: mat.length, cols: 1 };
      }
      if (c === 0 && r >= 1) {
        if (r > mat.length) return '#REF!';
        return { __range: true, values: mat[r - 1].slice(), rows: 1, cols: mat[r - 1].length };
      }
      if (r < 1 || r > mat.length || c < 1 || c > (mat[0] ? mat[0].length : 0)) return '#REF!';
      return mat[r - 1][c - 1];
    },

    // B10-12: Empty 3rd arg defaults to 1 + error propagation
    MATCH: (args, ev) => {
      if (args.length < 2) return '#VALUE!';
      const key = ev(args[0]); if (isErr(key)) return key;
      const arr = ev(args[1]); if (isErr(arr)) return arr;
      const list = (arr && arr.__range) ? arr.values : [arr];
      let matchType = 1;
      if (args[2] && args[2].type !== 'Empty') {
        const mRaw = ev(args[2]); if (isErr(mRaw)) return mRaw;
        matchType = Math.trunc(toNum(mRaw));
      }
      if (Number.isNaN(matchType)) return '#VALUE!';
      if (matchType === 0) {
        for (let i = 0; i < list.length; i++) {
          if (typeof key === 'string' && (key.includes('*') || key.includes('?'))) {
            if (wildcardMatch(list[i], key)) return i + 1;
          } else if (valsEqualExcel(list[i], key)) return i + 1;
        }
        return '#N/A';
      }
      if (matchType > 0) {
        let best = -1;
        for (let i = 0; i < list.length; i++) {
          if (list[i] === '' || list[i] === null || isErr(list[i]) || typeof list[i] !== typeof key) continue;
          if (cmpExcel(list[i], key) <= 0) best = i;
          else break;
        }
        return best >= 0 ? best + 1 : '#N/A';
      }
      let best = -1;
      for (let i = 0; i < list.length; i++) {
        if (list[i] === '' || list[i] === null || isErr(list[i]) || typeof list[i] !== typeof key) continue;
        if (cmpExcel(list[i], key) >= 0) best = i;
        else break;
      }
      return best >= 0 ? best + 1 : '#N/A';
    },

    // B10-9: Support 2D return_array for both vertical and horizontal XLOOKUP
    XLOOKUP: (args, ev) => {
      if (args.length < 3) return '#VALUE!';
      const key = ev(args[0]); if (isErr(key)) return key;
      const look = ev(args[1]); if (isErr(look)) return look;
      const ret = ev(args[2]); if (isErr(ret)) return ret;
      const evalNotFound = () => ((args[3] && args[3].type !== 'Empty') ? ev(args[3]) : '#N/A');
      const rawMatch = (args[4] && args[4].type !== 'Empty') ? ev(args[4]) : 0;
      if (isErr(rawMatch)) return rawMatch;
      const matchMode = Math.trunc(toNum(rawMatch));
      if (!Number.isFinite(matchMode) || ![-1, 0, 1, 2].includes(matchMode)) return '#VALUE!';
      const rawSearch = (args[5] && args[5].type !== 'Empty') ? ev(args[5]) : 1;
      if (isErr(rawSearch)) return rawSearch;
      const searchMode = Math.trunc(toNum(rawSearch));
      if (!Number.isFinite(searchMode) || ![1, -1].includes(searchMode)) return '#VALUE!';
      const lVals = (look && look.__range) ? look.values : [look];
      const retMat = to2D(ret);
      const isHoriz = !!(look && look.__range && look.rows === 1 && look.cols > 1);

      const getRetAt = (idx) => {
        if (!isHoriz) {
          const row = retMat[idx];
          if (!row) return '#VALUE!';
          return row.length === 1 ? row[0] : { __range: true, values: row.slice(), rows: 1, cols: row.length };
        }
        const col = retMat.map((r) => r[idx]);
        return col.length === 1 ? col[0] : { __range: true, values: col, rows: col.length, cols: 1 };
      };

      if (!isHoriz && retMat.length !== lVals.length) return '#VALUE!';
      if (isHoriz && (retMat[0] ? retMat[0].length : 0) !== lVals.length) return '#VALUE!';

      const indices = [];
      if (searchMode === -1) { for (let i = lVals.length - 1; i >= 0; i--) indices.push(i); }
      else { for (let i = 0; i < lVals.length; i++) indices.push(i); }

      if (matchMode === 0 || matchMode === 2) {
        for (const i of indices) {
          const hit = matchMode === 2 ? wildcardMatch(lVals[i], key) : valsEqualExcel(lVals[i], key);
          if (hit) return getRetAt(i);
        }
        return evalNotFound();
      }
      let bestIdx = -1;
      for (const i of indices) {
        const cellVal = lVals[i];
        if (cellVal === '' || cellVal === null || cellVal === undefined || isErr(cellVal)) continue;
        if (valsEqualExcel(cellVal, key)) return getRetAt(i);
        if (typeof cellVal !== typeof key) continue;
        if (matchMode === -1 && cmpExcel(cellVal, key) < 0) {
          if (bestIdx === -1 || cmpExcel(cellVal, lVals[bestIdx]) > 0) bestIdx = i;
        } else if (matchMode === 1 && cmpExcel(cellVal, key) > 0) {
          if (bestIdx === -1 || cmpExcel(cellVal, lVals[bestIdx]) < 0) bestIdx = i;
        }
      }
      return bestIdx >= 0 ? getRetAt(bestIdx) : evalNotFound();
    },

    // B10-13: Keep error bindings in localEnv so IFERROR(x, fallback) works properly
    LET: (args, ev, ctx) => {
      if (!ctx || args.length < 3 || args.length % 2 === 0) return '#VALUE!';
      const localEnv = Object.assign({}, ctx.env || {});
      for (let i = 0; i < args.length - 1; i += 2) {
        const nameNode = args[i];
        if (!nameNode || nameNode.type !== 'Ident') return '#NAME?';
        localEnv[nameNode.name.toLowerCase()] = ctx.evalAst(args[i + 1], ctx.curSheet, localEnv);
      }
      return ctx.evalAst(args[args.length - 1], ctx.curSheet, localEnv);
    },

    CHOOSE: (args, ev) => {
      if (args.length < 2) return '#VALUE!';
      const idxRaw = ev(args[0]); if (isErr(idxRaw)) return idxRaw;
      const idx = Math.trunc(toNum(idxRaw));
      if (Number.isNaN(idx) || idx < 1 || idx >= args.length) return '#VALUE!';
      return ev(args[idx]);
    },

    // B10-14 + B10-18: Named Range single-cell resolution + #REF! for h<1||w<1
    OFFSET: (args, ev, ctx) => {
      if (!ctx || args.length < 3) return '#VALUE!';
      const refNode = args[0];
      let shName = ctx.curSheet, baseR1 = 0, baseC1 = 0, baseH = 1, baseW = 1;
      if (refNode.type === 'CellRef') {
        shName = refNode.ref.sheet || ctx.curSheet;
        baseR1 = refNode.ref.row; baseC1 = refNode.ref.col;
      } else if (refNode.type === 'RangeRef') {
        shName = refNode.start.sheet || refNode.end.sheet || ctx.curSheet;
        baseR1 = Math.min(refNode.start.row, refNode.end.row);
        baseC1 = Math.min(refNode.start.col, refNode.end.col);
        baseH = Math.abs(refNode.end.row - refNode.start.row) + 1;
        baseW = Math.abs(refNode.end.col - refNode.start.col) + 1;
      } else if (refNode.type === 'Ident' && ctx.wb && ctx.wb.namedRanges && ctx.wb.namedRanges[refNode.name.toLowerCase()]) {
        const nr = ctx.wb.namedRanges[refNode.name.toLowerCase()];
        const split = splitRangeOutsideQuotes(String(nr.ref || '').trim());
        if (split) {
          const p1 = ctx.parseCellRef(split[0]), p2 = ctx.parseCellRef(split[1]);
          if (!p1 || !p2) return '#REF!';
          shName = p1.sheet || p2.sheet || ctx.curSheet;
          baseR1 = Math.min(p1.row, p2.row); baseC1 = Math.min(p1.col, p2.col);
          baseH = Math.abs(p2.row - p1.row) + 1; baseW = Math.abs(p2.col - p1.col) + 1;
        } else {
          const p1 = ctx.parseCellRef(String(nr.ref || '').trim());
          if (!p1) return '#REF!';
          shName = p1.sheet || ctx.curSheet;
          baseR1 = p1.row; baseC1 = p1.col;
        }
      } else {
        const evaluated = ev(refNode);
        if (evaluated && evaluated.__range && evaluated.r1 != null) {
          shName = evaluated.sheet || ctx.curSheet;
          baseR1 = evaluated.r1; baseC1 = evaluated.c1;
          baseH = evaluated.rows; baseW = evaluated.cols;
        } else return '#VALUE!';
      }
      const dR = Math.trunc(toNum(ev(args[1])));
      const dC = Math.trunc(toNum(ev(args[2])));
      const h = (args[3] && args[3].type !== 'Empty') ? Math.trunc(toNum(ev(args[3]))) : baseH;
      const w = (args[4] && args[4].type !== 'Empty') ? Math.trunc(toNum(ev(args[4]))) : baseW;
      if (Number.isNaN(dR) || Number.isNaN(dC) || Number.isNaN(h) || Number.isNaN(w)) return '#VALUE!';
      if (h < 1 || w < 1) return '#REF!';
      const r1 = baseR1 + dR, c1 = baseC1 + dC;
      if (r1 < 0 || c1 < 0 || r1 + h > 10000 || c1 + w > 256) return '#REF!';
      if (h === 1 && w === 1) return ctx.evalCell(shName, r1, c1);
      const values = [];
      for (let r = r1; r < r1 + h; r++) {
        for (let c = c1; c < c1 + w; c++) values.push(ctx.evalCell(shName, r, c));
      }
      return { __range: true, sheet: shName, r1, c1, r2: r1 + h - 1, c2: c1 + w - 1, values, rows: h, cols: w };
    },

    INDIRECT: (args, ev, ctx) => {
      if (!ctx || args.length < 1) return '#REF!';
      const raw = ev(args[0]); if (isErr(raw)) return raw;
      return indirectResolve(toStr(raw).trim(), ev, ctx, new Set());
    },

    // ===== 2. AGGREGATE (19 function codes + ignore hidden/error options) =====
    AGGREGATE: (args, ev, ctx) => {
      if (args.length < 3) return '#VALUE!';
      const fRaw = ev(args[0]); if (isErr(fRaw)) return fRaw;
      const oRaw = ev(args[1]); if (isErr(oRaw)) return oRaw;
      const fnNum = Math.trunc(toNum(fRaw));
      const opt = Math.trunc(toNum(oRaw));
      if (Number.isNaN(fnNum) || Number.isNaN(opt) || fnNum < 1 || fnNum > 19 || opt < 0 || opt > 7) return '#VALUE!';
      const ignoreHidden = [1, 3, 5, 7].includes(opt);
      const ignoreErrors = [2, 3, 6, 7].includes(opt);
      const needsK = fnNum >= 14;
      const refArgs = needsK ? args.slice(2, -1) : args.slice(2);
      const kRaw = needsK ? ev(args[args.length - 1]) : 0;
      if (needsK && isErr(kRaw)) return kRaw;
      const kVal = needsK ? toNum(kRaw) : NaN;

      const rawVals = [];
      for (const a of refArgs) {
        const v = ev(a);
        if (v && v.__range) {
          const sh = (ctx && ctx.wb && v.sheet) ? (ctx.wb.sheets || []).find((s) => s.name.toLowerCase() === v.sheet.toLowerCase()) : null;
          let idx = 0;
          for (let r = 0; r < v.rows; r++) {
            const absR = v.r1 != null ? (v.r1 + r) : r;
            const hidden = ignoreHidden && sh && ctx && ctx.isRowHidden && ctx.isRowHidden(sh, absR);
            for (let c = 0; c < v.cols; c++) {
              const cellVal = v.values[idx++];
              if (!hidden) rawVals.push(cellVal);
            }
          }
        } else {
          rawVals.push(v);
        }
      }

      const nums = [];
      const nonEmpty = [];
      for (const v of rawVals) {
        if (isErr(v)) {
          if (ignoreErrors) continue;
          return v;
        }
        if (v !== '' && v !== null && v !== undefined) nonEmpty.push(v);
        if (typeof v === 'number' && Number.isFinite(v)) nums.push(v);
      }
      const sorted = nums.slice().sort((a, b) => a - b);
      const mean = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : NaN;
      const varSum = nums.length ? nums.reduce((acc, x) => acc + (x - mean) * (x - mean), 0) : NaN;

      switch (fnNum) {
        case 1: return nums.length ? mean : '#DIV/0!';
        case 2: return nums.length;
        case 3: return nonEmpty.length;
        case 4: return nums.length ? sorted[sorted.length - 1] : 0;
        case 5: return nums.length ? sorted[0] : 0;
        case 6: return nums.length ? nums.reduce((a, b) => a * b, 1) : 0;
        case 7: return nums.length > 1 ? Math.sqrt(varSum / (nums.length - 1)) : '#DIV/0!';
        case 8: return nums.length ? Math.sqrt(varSum / nums.length) : '#DIV/0!';
        case 9: return nums.reduce((a, b) => a + b, 0);
        case 10: return nums.length > 1 ? varSum / (nums.length - 1) : '#DIV/0!';
        case 11: return nums.length ? varSum / nums.length : '#DIV/0!';
        case 12: {
          if (!sorted.length) return '#NUM!';
          const mid = Math.floor(sorted.length / 2);
          return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
        }
        case 13: {
          const freq = new Map();
          let bestV = null, bestC = 1;
          for (const x of nums) {
            const c = (freq.get(x) || 0) + 1;
            freq.set(x, c);
            if (c > bestC) { bestC = c; bestV = x; }
          }
          return bestV === null ? '#N/A' : bestV;
        }
        case 14: {
          const k = Math.trunc(kVal);
          return (Number.isNaN(k) || k < 1 || k > sorted.length) ? '#NUM!' : sorted[sorted.length - k];
        }
        case 15: {
          const k = Math.trunc(kVal);
          return (Number.isNaN(k) || k < 1 || k > sorted.length) ? '#NUM!' : sorted[k - 1];
        }
        case 16:
        case 17: {
          const p = fnNum === 17 ? kVal / 4 : kVal;
          if (!sorted.length || Number.isNaN(p) || p < 0 || p > 1) return '#NUM!';
          const pos = p * (sorted.length - 1);
          const lo = Math.floor(pos), hi = Math.ceil(pos);
          return sorted[lo] + (pos - lo) * (sorted[hi] - sorted[lo]);
        }
        case 18:
        case 19: {
          const p = fnNum === 19 ? kVal / 4 : kVal;
          if (!sorted.length || Number.isNaN(p) || p <= 0 || p >= 1) return '#NUM!';
          const pos = p * (sorted.length + 1) - 1;
          if (pos < 0 || pos > sorted.length - 1) return '#NUM!';
          const lo = Math.floor(pos), hi = Math.ceil(pos);
          return sorted[lo] + (pos - lo) * (sorted[hi] - sorted[lo]);
        }
        default: return '#VALUE!';
      }
    },

    // ===== 3. ReDoS-Guarded Regex Functions (B10-3 + B10-10 Error Propagation) =====
    REGEXMATCH: (args, ev) => {
      if (args.length < 2) return '#VALUE!';
      const v0 = ev(args[0]); if (isErr(v0)) return v0;
      const v1 = ev(args[1]); if (isErr(v1)) return v1;
      const s = toStr(v0), pat = toStr(v1);
      if (isUnsafeRegex(pat) || s.length > 20000) return '#VALUE!';
      try { return new RegExp(pat).test(s); } catch (_) { return '#VALUE!'; }
    },
    REGEXEXTRACT: (args, ev) => {
      if (args.length < 2) return '#VALUE!';
      const v0 = ev(args[0]); if (isErr(v0)) return v0;
      const v1 = ev(args[1]); if (isErr(v1)) return v1;
      const s = toStr(v0), pat = toStr(v1);
      if (isUnsafeRegex(pat) || s.length > 20000) return '#VALUE!';
      try {
        const m = s.match(new RegExp(pat));
        if (!m) return '#N/A';
        return m[1] !== undefined ? m[1] : m[0];
      } catch (_) { return '#VALUE!'; }
    },
    REGEXREPLACE: (args, ev) => {
      if (args.length < 3) return '#VALUE!';
      const v0 = ev(args[0]); if (isErr(v0)) return v0;
      const v1 = ev(args[1]); if (isErr(v1)) return v1;
      const v2 = ev(args[2]); if (isErr(v2)) return v2;
      const s = toStr(v0), pat = toStr(v1), rep = toStr(v2);
      if (isUnsafeRegex(pat) || s.length > 20000) return '#VALUE!';
      try { return s.replace(new RegExp(pat, 'g'), rep); } catch (_) { return '#VALUE!'; }
    },

    // ===== 4. Financial & Statistical Functions (B10-10 Full Error Propagation) =====
    PMT: (args, ev) => {
      if (args.length < 3) return '#VALUE!';
      const r0 = ev(args[0]), r1 = ev(args[1]), r2 = ev(args[2]);
      const r3 = args[3] ? ev(args[3]) : 0, r4 = args[4] ? ev(args[4]) : 0;
      for (const x of [r0, r1, r2, r3, r4]) if (isErr(x)) return x;
      const rate = toNum(r0), nper = toNum(r1), pv = toNum(r2), fv = toNum(r3), type = toNum(r4);
      if ([rate, nper, pv, fv, type].some(Number.isNaN) || nper === 0) return '#NUM!';
      if (rate === 0) return -(pv + fv) / nper;
      if (type === 1 && rate === -1) return '#DIV/0!';
      const pvif = Math.pow(1 + rate, nper);
      if (!Number.isFinite(pvif) || pvif === 1) return '#NUM!';
      let pmt = rate / (pvif - 1) * -(pv * pvif + fv);
      if (type === 1) pmt /= (1 + rate);
      return Number.isFinite(pmt) ? pmt : '#NUM!';
    },
    PV: (args, ev) => {
      if (args.length < 3) return '#VALUE!';
      const r0 = ev(args[0]), r1 = ev(args[1]), r2 = ev(args[2]);
      const r3 = args[3] ? ev(args[3]) : 0, r4 = args[4] ? ev(args[4]) : 0;
      for (const x of [r0, r1, r2, r3, r4]) if (isErr(x)) return x;
      const rate = toNum(r0), nper = toNum(r1), pmt = toNum(r2), fv = toNum(r3), type = toNum(r4);
      if ([rate, nper, pmt, fv, type].some(Number.isNaN)) return '#VALUE!';
      if (rate === 0) return -(fv + pmt * nper);
      const pvif = Math.pow(1 + rate, nper);
      if (!Number.isFinite(pvif) || pvif === 0) return '#NUM!';
      const res = -(fv + pmt * (1 + rate * type) * (pvif - 1) / rate) / pvif;
      return Number.isFinite(res) ? res : '#NUM!';
    },
    FV: (args, ev) => {
      if (args.length < 3) return '#VALUE!';
      const r0 = ev(args[0]), r1 = ev(args[1]), r2 = ev(args[2]);
      const r3 = args[3] ? ev(args[3]) : 0, r4 = args[4] ? ev(args[4]) : 0;
      for (const x of [r0, r1, r2, r3, r4]) if (isErr(x)) return x;
      const rate = toNum(r0), nper = toNum(r1), pmt = toNum(r2), pv = toNum(r3), type = toNum(r4);
      if ([rate, nper, pmt, pv, type].some(Number.isNaN)) return '#VALUE!';
      if (rate === 0) return -(pv + pmt * nper);
      const pvif = Math.pow(1 + rate, nper);
      if (!Number.isFinite(pvif)) return '#NUM!';
      const res = -(pv * pvif + pmt * (1 + rate * type) * (pvif - 1) / rate);
      return Number.isFinite(res) ? res : '#NUM!';
    },
    NPV: (args, ev, ctx) => {
      if (args.length < 2) return '#VALUE!';
      const rRaw = ev(args[0]); if (isErr(rRaw)) return rRaw;
      const rate = toNum(rRaw);
      if (Number.isNaN(rate) || rate <= -1) return '#NUM!';
      const vals = ctx ? ctx.flattenValues(args.slice(1), ev) : args.slice(1).map(ev);
      let total = 0, t = 1;
      for (const v of vals) {
        if (isErr(v)) return v;
        if (typeof v === 'number') { total += v / Math.pow(1 + rate, t++); }
      }
      return total;
    },
    IRR: (args, ev, ctx) => {
      if (args.length < 1) return '#VALUE!';
      const raw = ctx ? ctx.flattenValues([args[0]], ev) : [ev(args[0])];
      const cfs = [];
      for (const v of raw) {
        if (isErr(v)) return v;
        if (typeof v === 'number') cfs.push(v);
      }
      if (cfs.length < 2) return '#NUM!';
      const hasPos = cfs.some((x) => x > 0), hasNeg = cfs.some((x) => x < 0);
      if (!hasPos || !hasNeg) return '#NUM!';
      const npvAt = (r) => cfs.reduce((acc, cf, i) => acc + cf / Math.pow(1 + r, i), 0);
      const dNpvAt = (r) => cfs.reduce((acc, cf, i) => (i === 0 ? acc : acc - i * cf / Math.pow(1 + r, i + 1)), 0);
      let r = 0.1;
      if (args[1] && args[1].type !== 'Empty') {
        const gRaw = ev(args[1]); if (isErr(gRaw)) return gRaw;
        r = toNum(gRaw);
        if (Number.isNaN(r)) return '#VALUE!';
      }
      for (let it = 0; it < 60; it++) {
        const f = npvAt(r), df = dNpvAt(r);
        if (Math.abs(f) < 1e-9) return r;
        if (Math.abs(df) < 1e-12) break;
        const next = r - f / df;
        if (!Number.isFinite(next) || next <= -0.999999) break;
        r = next;
      }
      let lo = -0.99, hi = 10;
      let flo = npvAt(lo), fhi = npvAt(hi);
      if (flo * fhi > 0) return '#NUM!';
      for (let it = 0; it < 80; it++) {
        const mid = (lo + hi) / 2, fm = npvAt(mid);
        if (Math.abs(fm) < 1e-9 || (hi - lo) < 1e-9) return mid;
        if (flo * fm <= 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
      }
      return (lo + hi) / 2;
    },

    'STDEV.S': (args, ev, ctx) => {
      const raw = ctx ? ctx.flattenValues(args, ev) : args.map(ev);
      const vals = [];
      for (const v of raw) {
        if (isErr(v)) return v;
        if (typeof v === 'number') vals.push(v);
      }
      if (vals.length < 2) return '#DIV/0!';
      const m = vals.reduce((a, b) => a + b, 0) / vals.length;
      return Math.sqrt(vals.reduce((a, x) => a + (x - m) * (x - m), 0) / (vals.length - 1));
    },
    'STDEV.P': (args, ev, ctx) => {
      const raw = ctx ? ctx.flattenValues(args, ev) : args.map(ev);
      const vals = [];
      for (const v of raw) {
        if (isErr(v)) return v;
        if (typeof v === 'number') vals.push(v);
      }
      if (!vals.length) return '#DIV/0!';
      const m = vals.reduce((a, b) => a + b, 0) / vals.length;
      return Math.sqrt(vals.reduce((a, x) => a + (x - m) * (x - m), 0) / vals.length);
    },
    STDEV: (args, ev, ctx) => S10_FUNCS['STDEV.S'](args, ev, ctx),
    CORREL: (args, ev) => {
      if (args.length < 2) return '#VALUE!';
      const a = ev(args[0]), b = ev(args[1]);
      if (isErr(a)) return a; if (isErr(b)) return b;
      const xs = (a && a.__range) ? a.values : [a];
      const ys = (b && b.__range) ? b.values : [b];
      if (xs.length !== ys.length) return '#N/A';
      const px = [], py = [];
      for (let i = 0; i < xs.length; i++) {
        if (isErr(xs[i])) return xs[i];
        if (isErr(ys[i])) return ys[i];
        if (typeof xs[i] === 'number' && typeof ys[i] === 'number') { px.push(xs[i]); py.push(ys[i]); }
      }
      const n = px.length;
      if (n < 2) return '#DIV/0!';
      const mx = px.reduce((s, v) => s + v, 0) / n;
      const my = py.reduce((s, v) => s + v, 0) / n;
      let num = 0, dx2 = 0, dy2 = 0;
      for (let i = 0; i < n; i++) {
        const dx = px[i] - mx, dy = py[i] - my;
        num += dx * dy; dx2 += dx * dx; dy2 += dy * dy;
      }
      const den = Math.sqrt(dx2 * dy2);
      return den === 0 ? '#DIV/0!' : num / den;
    },
  };

  // ===== 5. Pure Auditing, Cleaning & Flash Fill Algorithms (B10-7, B10-17 Hardened) =====
  function colToLetters(c) {
    let n = c + 1, s = '';
    while (n > 0) { const rem = (n - 1) % 26; s = String.fromCharCode(65 + rem) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }

  function lettersToCol(str) {
    let n = 0;
    const up = String(str || '').toUpperCase();
    for (let i = 0; i < up.length; i++) n = n * 26 + (up.charCodeAt(i) - 64);
    return n - 1;
  }

  function parseSimpleRef(tok) {
    const m = String(tok || '').trim().match(/^\$?([A-Za-z]+)\$?(\d+)$/);
    if (!m) return null;
    return { row: parseInt(m[2], 10) - 1, col: lettersToCol(m[1]) };
  }

  // B10-7: Strip quoted strings and skip cross-sheet refs (Sheet2!A1 / 'My Sheet'!A1:B2)
  function stripQuotedStrings(formula) {
    return String(formula || '').replace(/"(?:""|[^"])*"/g, '""');
  }

  function extractSameSheetRefsFromFormula(formula, namedRanges, activeSheetName) {
    const raw = String(formula || '');
    if (!raw.startsWith('=')) return [];
    const src = stripQuotedStrings(raw);
    const keys = new Set();

    // Remove cross-sheet references unless they explicitly target activeSheetName
    const cleaned = src.replace(/(?:'(?:[^']|'')+'|[A-Za-z_][A-Za-z0-9_]*)!\$?[A-Za-z]{1,3}\$?\d+(?:\s*:\s*\$?[A-Za-z]{1,3}\$?\d+)?/g, (full) => {
      const bang = full.lastIndexOf('!');
      let shName = full.slice(0, bang).trim();
      if (shName.startsWith("'") && shName.endsWith("'")) shName = shName.slice(1, -1).replace(/''/g, "'");
      if (activeSheetName && shName.toLowerCase() === String(activeSheetName).toLowerCase()) {
        return full.slice(bang + 1);
      }
      return ' ';
    });

    const rangeRx = /(?<![A-Za-z0-9_!'])\$?([A-Za-z]{1,3})\$?(\d+)\s*:\s*\$?([A-Za-z]{1,3})\$?(\d+)(?![A-Za-z0-9_(])/g;
    let m;
    while ((m = rangeRx.exec(cleaned)) !== null) {
      const c1 = lettersToCol(m[1]), r1 = parseInt(m[2], 10) - 1;
      const c2 = lettersToCol(m[3]), r2 = parseInt(m[4], 10) - 1;
      const rLo = Math.min(r1, r2), rHi = Math.min(Math.max(r1, r2), rLo + 200);
      const cLo = Math.min(c1, c2), cHi = Math.min(Math.max(c1, c2), cLo + 50);
      for (let r = rLo; r <= rHi; r++) {
        for (let c = cLo; c <= cHi; c++) keys.add(r + ',' + c);
      }
    }
    const cellRx = /(?<![A-Za-z0-9_!'])\$?([A-Za-z]{1,3})\$?(\d+)(?![A-Za-z0-9_(])/g;
    while ((m = cellRx.exec(cleaned)) !== null) {
      keys.add((parseInt(m[2], 10) - 1) + ',' + lettersToCol(m[1]));
    }
    if (namedRanges) {
      Object.keys(namedRanges).forEach((lk) => {
        const nr = namedRanges[lk];
        if (nr && nr.name && new RegExp('\\b' + nr.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(cleaned)) {
          extractSameSheetRefsFromFormula('=' + nr.ref, null, activeSheetName).forEach((k) => keys.add(k));
        }
      });
    }
    return Array.from(keys);
  }

  function findDependentsInSheet(sh, targetKey, namedRanges) {
    const deps = [];
    const cells = (sh && sh.cells) || {};
    Object.keys(cells).forEach((k) => {
      const raw = cells[k];
      if (typeof raw === 'string' && raw.startsWith('=')) {
        const refs = extractSameSheetRefsFromFormula(raw, namedRanges, sh.name);
        if (refs.includes(targetKey)) deps.push(k);
      }
    });
    return deps;
  }

  function findDuplicateKeysInRange(sh, comp, r1, c1, r2, c2) {
    const counts = new Map();
    const keysByVal = new Map();
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) {
        const k = r + ',' + c;
        const v = (comp && (k in comp)) ? comp[k] : (sh.cells && sh.cells[k]);
        const s = v == null ? '' : String(v).trim().toLowerCase();
        if (!s) continue;
        counts.set(s, (counts.get(s) || 0) + 1);
        if (!keysByVal.has(s)) keysByVal.set(s, []);
        keysByVal.get(s).push(k);
      }
    }
    const dups = new Set();
    counts.forEach((cnt, s) => { if (cnt > 1) keysByVal.get(s).forEach((k) => dups.add(k)); });
    return dups;
  }

  function splitTextToColumns(lines, mode, delimiter, fixedWidths) {
    return (lines || []).map((ln) => {
      const s = String(ln == null ? '' : ln);
      if (mode === 'fixed') {
        const widths = (fixedWidths || []).map((n) => Math.max(1, parseInt(n, 10) || 0)).filter(Boolean);
        if (!widths.length) return [s];
        const cols = [];
        let pos = 0;
        for (const w of widths) {
          cols.push(s.slice(pos, pos + w).trim());
          pos += w;
        }
        if (pos < s.length) cols.push(s.slice(pos).trim());
        return cols;
      }
      const sep = delimiter === '\\t' ? '\t' : (delimiter || ',');
      return s.split(sep).map((p) => p.trim());
    });
  }

  function transposeMatrix(mat) {
    if (!mat || !mat.length) return [];
    const rows = mat.length, cols = Math.max(...mat.map((r) => r.length));
    const out = Array.from({ length: cols }, () => new Array(rows).fill(''));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < mat[r].length; c++) out[c][r] = mat[r][c];
    }
    return out;
  }

  function deduplicateRows(rows, keyColIndices) {
    const seen = new Set();
    const kept = [];
    let removed = 0;
    const idxs = (keyColIndices && keyColIndices.length) ? keyColIndices : null;
    for (const row of (rows || [])) {
      const cols = idxs || row.map((_, i) => i);
      const sig = cols.map((i) => String(row[i] == null ? '' : row[i]).trim().toLowerCase()).join('\u0001');
      if (seen.has(sig)) removed++;
      else { seen.add(sig); kept.push(row); }
    }
    return { kept, removed };
  }

  // B10-17: Every rule validates ALL examplePairs before returning
  function inferFlashFill(srcValues, examplePairs) {
    if (!examplePairs || !examplePairs.length) return null;
    const ex0 = examplePairs[0];
    const s0 = String(ex0.src || '').trim(), o0 = String(ex0.out || '');
    if (!s0) return null;
    const checkAll = (fn) => examplePairs.every((e) => fn(e.src) === String(e.out || ''));

    // Rule 1: Case transformations
    const upFn = (v) => String(v || '').trim().toUpperCase();
    if (o0 === upFn(s0) && o0 !== s0 && checkAll(upFn)) return upFn;
    const lowFn = (v) => String(v || '').trim().toLowerCase();
    if (o0 === lowFn(s0) && o0 !== s0 && checkAll(lowFn)) return lowFn;
    const titleFn = (x) => String(x || '').trim().replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
    if (o0 === titleFn(s0) && o0 !== s0 && checkAll(titleFn)) return titleFn;

    // Rule 2: Prefix + Source + Suffix
    const pos = o0.indexOf(s0);
    if (pos >= 0) {
      const pre = o0.slice(0, pos), suf = o0.slice(pos + s0.length);
      const wrapFn = (v) => pre + String(v || '').trim() + suf;
      if (checkAll(wrapFn)) return wrapFn;
    }

    // Rule 3: Delimiter token extraction
    const delims = [' ', ',', '@', '-', '/', '_', '.'];
    for (const d of delims) {
      if (!s0.includes(d)) continue;
      const parts = s0.split(d);
      const idx = parts.findIndex((p) => p === o0 || p.toLowerCase() === o0.toLowerCase());
      if (idx >= 0) {
        const wantUpper = o0 === parts[idx].toUpperCase() && o0 !== parts[idx];
        const wantLower = o0 === parts[idx].toLowerCase() && o0 !== parts[idx];
        const fn = (v) => {
          const seg = (String(v || '').trim().split(d)[idx] || '');
          return wantUpper ? seg.toUpperCase() : (wantLower ? seg.toLowerCase() : seg);
        };
        if (checkAll(fn)) return fn;
      }
    }

    // Rule 4: Initials extraction (validated against ALL examples!)
    const initFn = (v) => String(v || '').trim().split(/\s+/).filter(Boolean).map((w) => w[0].toUpperCase()).join('');
    if (o0 === initFn(s0) && checkAll(initFn)) return initFn;

    // Rule 5: Fixed left/right substring length
    if (s0.startsWith(o0) && o0.length > 0) {
      const n = o0.length;
      const leftFn = (v) => String(v || '').trim().slice(0, n);
      if (checkAll(leftFn)) return leftFn;
    }
    if (s0.endsWith(o0) && o0.length > 0) {
      const n = o0.length;
      const rightFn = (v) => String(v || '').trim().slice(-n);
      if (checkAll(rightFn)) return rightFn;
    }
    return null;
  }

  function cleanCellText(val, mode) {
    const s = String(val == null ? '' : val);
    if (mode === 'trim') return s.trim().replace(/\s+/g, ' ');
    if (mode === 'nonprint') return s.replace(/[\x00-\x1F\x7F-\x9F]/g, '').trim();
    if (mode === 'upper') return s.toUpperCase();
    if (mode === 'lower') return s.toLowerCase();
    if (mode === 'title') return s.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
    return s;
  }

  root.__sdsV6S10Funcs = S10_FUNCS;
  root.__sdsV6S10Core = {
    colToLetters,
    lettersToCol,
    parseSimpleRef,
    isUnsafeRegex,
    extractSameSheetRefsFromFormula,
    findDependentsInSheet,
    findDuplicateKeysInRange,
    splitTextToColumns,
    transposeMatrix,
    deduplicateRows,
    inferFlashFill,
    cleanCellText,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== v6 Sprint S10 Excel Power Tools UI Controller (B10 Hardened) ===== */
(function () {
  'use strict';

  const C = window.__sdsV6S10Core;
  if (!C) return;

  const byId = (id) => document.getElementById(id);
  const bind = (id, fn) => { const el = byId(id); if (el) el.addEventListener('click', fn); };
  const s5 = () => window.__sdsV6S5;

  const UI = {
    tracePrec: new Set(),
    traceDep: new Set(),
    traceErr: new Set(),
    dupKeys: new Set(),
    dupActive: false,
    watches: [],
    formRowIdx: 1,
  };

  function toast(msg) {
    if (window.__studioBridge && typeof window.__studioBridge.showToast === 'function') {
      window.__studioBridge.showToast(msg);
    }
  }

  function getSelectionBounds() {
    const api = s5();
    const st = api?.getState?.();
    const sel = st?.sel || { r1: 0, c1: 0, r2: 0, c2: 0 };
    return {
      r1: Math.min(sel.r1, sel.r2),
      r2: Math.max(sel.r1, sel.r2),
      c1: Math.min(sel.c1, sel.c2),
      c2: Math.max(sel.c1, sel.c2),
    };
  }

  function activeCompMap() {
    const api = s5();
    const sh = api?.activeSheet?.();
    const st = api?.getState?.();
    return (sh && st && st.computed && st.computed[sh.id]) || {};
  }

  function getCellDisplay(sh, comp, r, c) {
    const k = r + ',' + c;
    const v = (k in comp) ? comp[k] : (sh.cells && sh.cells[k]);
    return v == null ? '' : String(v);
  }

  function switchTab(tabName) {
    document.querySelectorAll('.s10-tab-btn').forEach((b) => {
      const active = b.getAttribute('data-s10-tab') === tabName;
      b.classList.toggle('bg-indigo-600', active);
      b.classList.toggle('text-white', active);
      b.classList.toggle('bg-slate-100', !active);
      b.classList.toggle('text-slate-700', !active);
    });
    document.querySelectorAll('.s10-tab-pane').forEach((p) => {
      p.classList.toggle('hidden', p.getAttribute('data-s10-pane') !== tabName);
    });
    if (tabName === 'lookups') renderNamedRangesList();
    if (tabName === 'form') renderDataEntryForm();
  }

  function openPowerModal(tabName) {
    switchTab(tabName || 'lookups');
    byId('s10PowerModal')?.classList.remove('hidden');
  }

  // Wrap S6 decorateCell to render S10 Trace & Duplicate highlights
  if (window.__sdsV6S6 && typeof window.__sdsV6S6.decorateCell === 'function') {
    const origDecorate = window.__sdsV6S6.decorateCell;
    window.__sdsV6S6.decorateCell = function (el, sh, r, c, val, colLeft, rowTop, getColW, getRowH) {
      origDecorate(el, sh, r, c, val, colLeft, rowTop, getColW, getRowH);
      const k = r + ',' + c;
      el.classList.toggle('s10-trace-prec', UI.tracePrec.has(k));
      el.classList.toggle('s10-trace-dep', UI.traceDep.has(k));
      el.classList.toggle('s10-trace-err', UI.traceErr.has(k));
      el.classList.toggle('s10-dup-cell', UI.dupActive && UI.dupKeys.has(k));
    };
  }

  // ===== 1. Named Ranges Manager (B10-1: 100% textContent, zero innerHTML XSS) =====
  function renderNamedRangesList() {
    const list = byId('s10NrList');
    const wb = s5()?.activeWb?.();
    if (!list || !wb) return;
    wb.namedRanges = wb.namedRanges || {};
    const keys = Object.keys(wb.namedRanges);
    list.innerHTML = '';
    if (!keys.length) {
      const empty = document.createElement('div');
      empty.className = 'text-xs text-slate-400 italic p-2';
      empty.textContent = 'No Named Ranges defined yet. Example: TaxRate → B2';
      list.appendChild(empty);
      return;
    }
    keys.forEach((lk) => {
      const nr = wb.namedRanges[lk];
      const row = document.createElement('div');
      row.className = 'flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50 text-xs';
      const left = document.createElement('div');
      left.className = 'min-w-0 truncate';
      const nameEl = document.createElement('strong');
      nameEl.className = 'font-mono text-indigo-700';
      nameEl.textContent = String(nr.name || '');
      const refEl = document.createElement('span');
      refEl.className = 'text-slate-500';
      refEl.textContent = ' → ' + String(nr.ref || '');
      left.append(nameEl, refEl);
      const del = document.createElement('button');
      del.type = 'button'; del.className = 's5-btn text-rose-600 shrink-0'; del.textContent = 'Delete';
      del.onclick = () => {
        delete wb.namedRanges[lk];
        s5().recalcAndRender();
        s5().scheduleSave();
        renderNamedRangesList();
      };
      row.append(left, del);
      list.appendChild(row);
    });
  }

  function addNamedRange() {
    const wb = s5()?.activeWb?.();
    if (!wb) return;
    const rawName = (byId('s10NrNameInput')?.value || '').trim();
    const rawRef = (byId('s10NrRefInput')?.value || '').trim();
    if (!/^[A-Za-z_][A-Za-z0-9_.]*$/.test(rawName)) { toast('Invalid range name (use letters/numbers/underscore)'); return; }
    if (!rawRef || /[<>]/.test(rawRef)) { toast('Enter a valid cell or range reference (e.g. B2 or A1:C10)'); return; }
    wb.namedRanges = wb.namedRanges || {};
    wb.namedRanges[rawName.toLowerCase()] = { name: rawName, ref: rawRef };
    if (byId('s10NrNameInput')) byId('s10NrNameInput').value = '';
    if (byId('s10NrRefInput')) byId('s10NrRefInput').value = '';
    s5().recalcAndRender();
    s5().scheduleSave();
    renderNamedRangesList();
    toast('Saved Named Range: ' + rawName);
  }

  // ===== 2. What-If 1D / 2D Data Table (B10-16: Deep-cloned evaluation + cross-sheet formula support) =====
  function runWhatIfTable() {
    const api = s5();
    const wb = api?.activeWb?.(), sh = api?.activeSheet?.();
    if (!wb || !sh || typeof api.evaluateWorkbook !== 'function' || typeof api.parseCellRef !== 'function') {
      toast('Evaluator unavailable'); return;
    }
    const outRef = api.parseCellRef((byId('s10WiFormulaCell')?.value || '').trim());
    const rowInRef = api.parseCellRef((byId('s10WiRowInput')?.value || '').trim());
    const colInRef = api.parseCellRef((byId('s10WiColInput')?.value || '').trim());
    const rowVals = (byId('s10WiRowVals')?.value || '').split(',').map((s) => s.trim()).filter(Boolean);
    const colVals = (byId('s10WiColVals')?.value || '').split(',').map((s) => s.trim()).filter(Boolean);
    const destRef = C.parseSimpleRef(byId('s10WiDestCell')?.value || 'E2');
    if (!outRef || !rowInRef || !rowVals.length || !destRef) {
      toast('Provide Formula cell, Input 1 cell, comma-separated Input 1 values, and Destination cell');
      return;
    }

    const is2D = !!(colInRef && colVals.length);
    const cloneWb = JSON.parse(JSON.stringify(wb));
    const findCloneSheet = (shName) => {
      if (!shName) return cloneWb.sheets.find((s) => s.id === sh.id);
      return cloneWb.sheets.find((s) => s.name.toLowerCase() === shName.toLowerCase()) || null;
    };
    const outSh = findCloneSheet(outRef.sheet);
    const rowInSh = findCloneSheet(rowInRef.sheet);
    const colInSh = is2D ? findCloneSheet(colInRef.sheet) : null;
    if (!outSh || !rowInSh || (is2D && !colInSh)) { toast('Referenced sheet not found'); return; }

    const rk = rowInRef.row + ',' + rowInRef.col;
    const ck = is2D ? (colInRef.row + ',' + colInRef.col) : null;
    const ok = outRef.row + ',' + outRef.col;

    // Compute entire output matrix on the isolated clone first so destination overlap never corrupts evaluation
    const writes = [];
    if (!is2D) {
      writes.push([destRef.row, destRef.col, 'Input']);
      writes.push([destRef.row, destRef.col + 1, 'Output (' + (byId('s10WiFormulaCell')?.value || '').trim().toUpperCase() + ')']);
      rowVals.forEach((v, idx) => {
        rowInSh.cells[rk] = v;
        const comp = api.evaluateWorkbook(cloneWb);
        const res = comp[outSh.id] ? comp[outSh.id][ok] : '';
        writes.push([destRef.row + 1 + idx, destRef.col, v]);
        writes.push([destRef.row + 1 + idx, destRef.col + 1, res == null ? '' : String(res)]);
      });
    } else {
      writes.push([destRef.row, destRef.col, 'In1 \\ In2']);
      colVals.forEach((cv, j) => writes.push([destRef.row, destRef.col + 1 + j, cv]));
      rowVals.forEach((rv, i) => {
        writes.push([destRef.row + 1 + i, destRef.col, rv]);
        colVals.forEach((cv, j) => {
          rowInSh.cells[rk] = rv;
          colInSh.cells[ck] = cv;
          const comp = api.evaluateWorkbook(cloneWb);
          const res = comp[outSh.id] ? comp[outSh.id][ok] : '';
          writes.push([destRef.row + 1 + i, destRef.col + 1 + j, res == null ? '' : String(res)]);
        });
      });
    }

    if (writes.length) {
      let minR = Infinity, maxR = -Infinity, minC = Infinity, maxC = -Infinity;
      writes.forEach(([r, c]) => { if (r < minR) minR = r; if (r > maxR) maxR = r; if (c < minC) minC = c; if (c > maxC) maxC = c; });
      if (window.__sdsV6S11?.isRangeEditBlocked?.(sh, minR, minC, maxR, maxC)) return;
    }
    api.pushUndoSnapshot('What-If Data Table');
    writes.forEach(([r, c, val]) => { sh.cells[r + ',' + c] = val; });
    api.recalcAndRender();
    api.scheduleSave();
    byId('s10PowerModal')?.classList.add('hidden');
    toast('Generated ' + (is2D ? '2D' : '1D') + ' What-If Data Table');
  }

  // ===== 3. Watch Window (B10-2: 100% textContent XSS-safe) & Auditing =====
  function renderWatchWindow() {
    const body = byId('s10WatchBody');
    const wb = s5()?.activeWb?.();
    const st = s5()?.getState?.();
    if (!body || !wb) return;
    body.innerHTML = '';
    if (!UI.watches.length) {
      const empty = document.createElement('div');
      empty.className = 'text-[11px] text-slate-400 italic p-2';
      empty.textContent = 'No watched cells. Click + Watch Selected Cell.';
      body.appendChild(empty);
      return;
    }
    UI.watches.forEach((w, idx) => {
      const sh = (wb.sheets || []).find((s) => s.name === w.sheetName);
      const k = w.r + ',' + w.c;
      const raw = sh && sh.cells ? (sh.cells[k] || '') : '';
      const val = (sh && st && st.computed && st.computed[sh.id] && (k in st.computed[sh.id])) ? st.computed[sh.id][k] : raw;
      const row = document.createElement('div');
      row.className = 'flex items-center justify-between gap-2 px-2 py-1 rounded border border-slate-200 bg-slate-50 text-[11px]';
      const info = document.createElement('div');
      info.className = 'min-w-0 flex-1 truncate';
      const addrEl = document.createElement('strong');
      addrEl.textContent = w.sheetName + '!' + w.addr;
      const eqTxt = document.createTextNode(' = ');
      const valEl = document.createElement('span');
      valEl.className = 'font-mono text-indigo-700';
      valEl.textContent = String(val ?? '');
      info.append(addrEl, eqTxt, valEl);
      if (String(raw).startsWith('=')) {
        const fEl = document.createElement('span');
        fEl.className = 'text-slate-400 ml-1';
        fEl.textContent = String(raw);
        info.appendChild(fEl);
      }
      const rm = document.createElement('button');
      rm.type = 'button'; rm.className = 'text-rose-500 font-bold px-1 shrink-0'; rm.textContent = '×';
      rm.onclick = () => { UI.watches.splice(idx, 1); renderWatchWindow(); };
      row.append(info, rm);
      body.appendChild(row);
    });
  }

  function watchActiveCell() {
    const sh = s5()?.activeSheet?.();
    const b = getSelectionBounds();
    if (!sh) return;
    const addr = C.colToLetters(b.c1) + (b.r1 + 1);
    if (!UI.watches.some((w) => w.sheetName === sh.name && w.addr === addr)) {
      UI.watches.push({ sheetName: sh.name, addr, r: b.r1, c: b.c1 });
    }
    byId('s10WatchPanel')?.classList.remove('hidden');
    renderWatchWindow();
  }

  function tracePrecedents() {
    const wb = s5()?.activeWb?.(), sh = s5()?.activeSheet?.();
    if (!wb || !sh) return;
    const b = getSelectionBounds();
    const raw = sh.cells[b.r1 + ',' + b.c1] || '';
    UI.tracePrec = new Set(C.extractSameSheetRefsFromFormula(raw, wb.namedRanges, sh.name));
    s5().renderVirtualGrid();
    toast('Traced ' + UI.tracePrec.size + ' precedent cell(s)');
  }

  function traceDependents() {
    const wb = s5()?.activeWb?.(), sh = s5()?.activeSheet?.();
    if (!wb || !sh) return;
    const b = getSelectionBounds();
    UI.traceDep = new Set(C.findDependentsInSheet(sh, b.r1 + ',' + b.c1, wb.namedRanges));
    s5().renderVirtualGrid();
    toast('Traced ' + UI.traceDep.size + ' dependent cell(s)');
  }

  function traceErrors() {
    const sh = s5()?.activeSheet?.();
    if (!sh) return;
    const comp = activeCompMap();
    const errs = [];
    Object.keys(comp).forEach((k) => {
      if (typeof comp[k] === 'string' && comp[k].startsWith('#')) errs.push(k);
    });
    UI.traceErr = new Set(errs);
    s5().renderVirtualGrid();
    if (errs.length) {
      const [r, c] = errs[0].split(',').map(Number);
      s5().moveSelection(r, c, false);
      toast('Found ' + errs.length + ' formula error cell(s); jumped to ' + C.colToLetters(c) + (r + 1));
    } else {
      toast('No formula errors in active sheet');
    }
  }

  function toggleHighlightDuplicates() {
    const sh = s5()?.activeSheet?.();
    if (!sh) return;
    UI.dupActive = !UI.dupActive;
    if (UI.dupActive) {
      const b = getSelectionBounds();
      const single = (b.r1 === b.r2 && b.c1 === b.c2);
      const r1 = single ? 0 : b.r1, r2 = single ? Math.max(50, ...Object.keys(sh.cells).map((k) => Number(k.split(',')[0]) || 0)) : b.r2;
      const c1 = b.c1, c2 = b.c2;
      UI.dupKeys = C.findDuplicateKeysInRange(sh, activeCompMap(), r1, c1, r2, c2);
      toast('Highlighted ' + UI.dupKeys.size + ' duplicate cell(s)');
    } else {
      UI.dupKeys.clear();
      toast('Cleared duplicate highlights');
    }
    s5().renderVirtualGrid();
  }

  // ===== 4. Cleaning & Transform (B10-17 Hardened) =====
  function runFlashFill() {
    const api = s5(), sh = api?.activeSheet?.();
    if (!sh) return;
    const b = getSelectionBounds();
    const targetCol = b.c1;
    const srcCol = targetCol > 0 ? targetCol - 1 : targetCol + 1;
    const comp = activeCompMap();
    let maxSrcRow = 0;
    Object.keys(sh.cells).forEach((k) => {
      const [r, c] = k.split(',').map(Number);
      if (c === srcCol && r > maxSrcRow && String(sh.cells[k] || '').trim()) maxSrcRow = r;
    });
    // Skip row 0 if row 1 also has an example (row 0 is almost always a column header)
    const r0HasBoth = !!(getCellDisplay(sh, comp, 0, srcCol).trim() && getCellDisplay(sh, comp, 0, targetCol).trim());
    const r1HasBoth = !!(getCellDisplay(sh, comp, 1, srcCol).trim() && getCellDisplay(sh, comp, 1, targetCol).trim());
    const startScan = (r0HasBoth && r1HasBoth) ? 1 : 0;
    const examples = [];
    for (let r = startScan; r <= Math.min(maxSrcRow, Math.max(b.r2, startScan + 3)); r++) {
      const sv = getCellDisplay(sh, comp, r, srcCol).trim();
      const tv = getCellDisplay(sh, comp, r, targetCol).trim();
      if (sv && tv) examples.push({ r, src: sv, out: tv });
    }
    if (!examples.length) { toast('Type 1–2 example outputs in the adjacent column first, then press Ctrl+E'); return; }
    const fn = C.inferFlashFill([], examples);
    if (!fn) { toast('Could not infer a consistent Flash Fill pattern from examples'); return; }
    const startRow = examples[examples.length - 1].r + 1;
    if (window.__sdsV6S11?.isRangeEditBlocked?.(sh, startRow, targetCol, maxSrcRow, targetCol)) return;
    api.pushUndoSnapshot('Flash Fill');
    let filled = 0;
    for (let r = startRow; r <= maxSrcRow; r++) {
      const sv = getCellDisplay(sh, comp, r, srcCol);
      if (!sv.trim()) continue;
      if (!String(sh.cells[r + ',' + targetCol] || '').trim()) {
        sh.cells[r + ',' + targetCol] = fn(sv);
        filled++;
      }
    }
    api.recalcAndRender();
    api.scheduleSave();
    toast('Flash Fill completed ' + filled + ' row(s)');
  }

  async function runTextToColumns() {
    const api = s5(), sh = api?.activeSheet?.();
    if (!sh) return;
    const b = getSelectionBounds();
    const mode = byId('s10TtcMode')?.value || 'delim';
    const delim = byId('s10TtcDelim')?.value || ',';
    const widths = (byId('s10TtcWidths')?.value || '').split(',').map((s) => parseInt(s.trim(), 10)).filter((n) => n > 0);
    const comp = activeCompMap();
    const lines = [];
    for (let r = b.r1; r <= b.r2; r++) lines.push(getCellDisplay(sh, comp, r, b.c1));
    const split = C.splitTextToColumns(lines, mode, delim, widths);
    const maxCols = Math.max(1, ...split.map((cols) => cols.length));
    if (window.__sdsV6S11?.isRangeEditBlocked?.(sh, b.r1, b.c1, b.r1 + split.length - 1, b.c1 + maxCols - 1)) return;
    // Check if adjacent destination columns have existing data and confirm before overwriting
    let hasAdjacent = false;
    for (let i = 0; i < split.length && !hasAdjacent; i++) {
      for (let j = 1; j < maxCols; j++) {
        if (String(sh.cells[(b.r1 + i) + ',' + (b.c1 + j)] || '').trim()) { hasAdjacent = true; break; }
      }
    }
    if (hasAdjacent && window.__sdsDialog && typeof window.__sdsDialog.confirm === 'function') {
      if (!(await window.__sdsDialog.confirm('Adjacent columns contain data and will be overwritten. Continue?', 'Overwrite'))) return;
    }
    api.pushUndoSnapshot('Text-to-Columns');
    split.forEach((cols, i) => {
      cols.forEach((val, j) => { sh.cells[(b.r1 + i) + ',' + (b.c1 + j)] = val; });
    });
    api.recalcAndRender();
    api.scheduleSave();
    byId('s10PowerModal')?.classList.add('hidden');
    toast('Split ' + lines.length + ' row(s) into columns');
  }

  function runTranspose() {
    const api = s5(), sh = api?.activeSheet?.();
    if (!sh) return;
    const b = getSelectionBounds();
    const dest = C.parseSimpleRef(byId('s10TransDest')?.value || '');
    const mat = [];
    const fmtMat = [];
    sh.formats = sh.formats || {};
    for (let r = b.r1; r <= b.r2; r++) {
      const row = [], fRow = [];
      for (let c = b.c1; c <= b.c2; c++) {
        const k = r + ',' + c;
        row.push(sh.cells[k] != null ? String(sh.cells[k]) : '');
        fRow.push(sh.formats[k] ? Object.assign({}, sh.formats[k]) : null);
      }
      mat.push(row);
      fmtMat.push(fRow);
    }
    const trans = C.transposeMatrix(mat);
    const transFmt = C.transposeMatrix(fmtMat);
    const dr = dest ? dest.row : b.r1;
    const dc = dest ? dest.col : b.c1;
    if (!dest && window.__sdsV6S11?.isRangeEditBlocked?.(sh, b.r1, b.c1, b.r2, b.c2)) return;
    if (window.__sdsV6S11?.isRangeEditBlocked?.(sh, dr, dc, dr + Math.max(0, trans.length - 1), dc + Math.max(0, (trans[0]?.length || 1) - 1))) return;
    api.pushUndoSnapshot('Transpose');
    if (!dest) {
      for (let r = b.r1; r <= b.r2; r++) {
        for (let c = b.c1; c <= b.c2; c++) {
          delete sh.cells[r + ',' + c];
          delete sh.formats[r + ',' + c];
        }
      }
    }
    trans.forEach((row, i) => row.forEach((val, j) => {
      if (dr + i >= api.TOTAL_ROWS || dc + j >= api.TOTAL_COLS) return;
      const dk = (dr + i) + ',' + (dc + j);
      if (val !== '') sh.cells[dk] = val; else delete sh.cells[dk];
      const f = transFmt[i] && transFmt[i][j];
      if (f) sh.formats[dk] = f; else delete sh.formats[dk];
    }));
    api.recalcAndRender();
    api.scheduleSave();
    byId('s10PowerModal')?.classList.add('hidden');
    toast('Transposed ' + mat.length + '×' + (mat[0]?.length || 0) + ' range');
  }

  function runMultiColDedup() {
    const api = s5(), sh = api?.activeSheet?.();
    if (!sh) return;
    const b = getSelectionBounds();
    const comp = activeCompMap();
    const hasHeader = !!byId('s10DedupHdrChk')?.checked;
    const startR = hasHeader ? b.r1 + 1 : b.r1;
    if (startR > b.r2) { toast('Select at least 2 rows to deduplicate'); return; }
    sh.formats = sh.formats || {};
    const seen = new Set();
    const keptRows = [];
    let removed = 0;
    for (let r = startR; r <= b.r2; r++) {
      const sigParts = [];
      const rawRow = [];
      const fmtRow = [];
      for (let c = b.c1; c <= b.c2; c++) {
        const k = r + ',' + c;
        sigParts.push(getCellDisplay(sh, comp, r, c).trim().toLowerCase());
        rawRow.push(sh.cells[k] != null ? sh.cells[k] : '');
        fmtRow.push(sh.formats[k] ? Object.assign({}, sh.formats[k]) : null);
      }
      const sig = sigParts.join('\u0001');
      if (seen.has(sig)) removed++;
      else { seen.add(sig); keptRows.push({ rawRow, fmtRow }); }
    }
    if (!removed) { toast('No duplicate rows found in selection'); return; }
    if (window.__sdsV6S11?.isRangeEditBlocked?.(sh, startR, b.c1, b.r2, b.c2)) return;
    api.pushUndoSnapshot('Remove Duplicates');
    for (let r = startR; r <= b.r2; r++) {
      for (let c = b.c1; c <= b.c2; c++) {
        delete sh.cells[r + ',' + c];
        delete sh.formats[r + ',' + c];
      }
    }
    keptRows.forEach((item, i) => {
      item.rawRow.forEach((val, j) => {
        const dk = (startR + i) + ',' + (b.c1 + j);
        if (val !== '') sh.cells[dk] = val;
        if (item.fmtRow[j]) sh.formats[dk] = item.fmtRow[j];
      });
    });
    api.recalcAndRender();
    api.scheduleSave();
    toast('Removed ' + removed + ' duplicate row(s), kept ' + keptRows.length);
  }

  function runQuickClean(mode) {
    const api = s5(), sh = api?.activeSheet?.();
    if (!sh) return;
    const b = getSelectionBounds();
    if (window.__sdsV6S11?.isRangeEditBlocked?.(sh, b.r1, b.c1, b.r2, b.c2)) return;
    api.pushUndoSnapshot('Quick Clean (' + mode + ')');
    let changed = 0;
    for (let r = b.r1; r <= b.r2; r++) {
      for (let c = b.c1; c <= b.c2; c++) {
        const k = r + ',' + c;
        const v = sh.cells[k];
        if (typeof v === 'string' && !v.startsWith('=')) {
          const nv = C.cleanCellText(v, mode);
          if (nv !== v) { sh.cells[k] = nv; changed++; }
        }
      }
    }
    api.recalcAndRender();
    api.scheduleSave();
    toast('Cleaned ' + changed + ' cell(s)');
  }

  // ===== 5. Data Entry Form (+ Swipe-Delete) (B10-5: Scan full maxC + shift sh.formats/notes) =====
  function getSheetHeadersAndRowCount(sh) {
    let maxC = 0, maxR = 0;
    Object.keys(sh.cells || {}).forEach((k) => {
      if (!String(sh.cells[k] || '').trim()) return;
      const [r, c] = k.split(',').map(Number);
      if (c > maxC) maxC = c;
      if (r > maxR) maxR = r;
    });
    const headers = [];
    for (let c = 0; c <= Math.max(maxC, 0); c++) {
      const h = String(sh.cells['0,' + c] || '').trim();
      headers.push(h || ('Col ' + C.colToLetters(c)));
    }
    return { headers, maxR: Math.max(1, maxR) };
  }

  function renderDataEntryForm() {
    const sh = s5()?.activeSheet?.();
    const box = byId('s10FormFields');
    const ctr = byId('s10FormCounter');
    if (!sh || !box) return;
    const { headers, maxR } = getSheetHeadersAndRowCount(sh);
    UI.formRowIdx = Math.max(1, Math.min(UI.formRowIdx, maxR + 1));
    if (ctr) ctr.textContent = 'Row ' + (UI.formRowIdx + 1) + (UI.formRowIdx > maxR ? ' (New)' : (' of ' + (maxR + 1)));
    box.innerHTML = '';
    headers.forEach((h, c) => {
      const wrap = document.createElement('div');
      wrap.className = 'flex items-center gap-2 text-xs';
      const lbl = document.createElement('label');
      lbl.className = 'w-28 shrink-0 font-semibold text-slate-600 truncate';
      lbl.textContent = h;
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'flex-1 px-2 py-1 rounded border border-slate-300 text-xs';
      inp.setAttribute('data-s10-fcol', String(c));
      inp.value = sh.cells[UI.formRowIdx + ',' + c] || '';
      wrap.append(lbl, inp);
      box.appendChild(wrap);
    });
  }

  function saveDataEntryForm() {
    const api = s5(), sh = api?.activeSheet?.();
    if (!sh) return;
    const formInputs = Array.from(document.querySelectorAll('#s10FormFields input[data-s10-fcol]'));
    const maxCol = formInputs.reduce((m, inp) => Math.max(m, parseInt(inp.getAttribute('data-s10-fcol'), 10) || 0), 0);
    if (window.__sdsV6S11?.isRangeEditBlocked?.(sh, UI.formRowIdx, 0, UI.formRowIdx, maxCol)) return;
    api.pushUndoSnapshot('Data Form Edit');
    document.querySelectorAll('#s10FormFields input[data-s10-fcol]').forEach((inp) => {
      const c = parseInt(inp.getAttribute('data-s10-fcol'), 10);
      const k = UI.formRowIdx + ',' + c;
      if (inp.value === '') delete sh.cells[k];
      else sh.cells[k] = inp.value;
    });
    api.recalcAndRender();
    api.scheduleSave();
    renderDataEntryForm();
    toast('Saved row ' + (UI.formRowIdx + 1));
  }

  function deleteDataEntryRow() {
    const api = s5(), sh = api?.activeSheet?.();
    if (!sh) return;
    const { headers, maxR } = getSheetHeadersAndRowCount(sh);
    if (UI.formRowIdx > maxR) { toast('Nothing to delete on blank new row'); return; }
    if (window.__sdsV6S11?.isRangeEditBlocked?.(sh, UI.formRowIdx, 0, maxR, Math.max(0, headers.length - 1))) return;
    api.pushUndoSnapshot('Data Form Delete Row');
    sh.formats = sh.formats || {};
    sh.notes = sh.notes || {};
    for (let r = UI.formRowIdx; r < maxR; r++) {
      for (let c = 0; c < headers.length; c++) {
        const curK = r + ',' + c, nextK = (r + 1) + ',' + c;
        if (sh.cells[nextK] === undefined) delete sh.cells[curK]; else sh.cells[curK] = sh.cells[nextK];
        if (sh.formats[nextK] === undefined) delete sh.formats[curK]; else sh.formats[curK] = sh.formats[nextK];
        if (sh.notes[nextK] === undefined) delete sh.notes[curK]; else sh.notes[curK] = sh.notes[nextK];
      }
    }
    for (let c = 0; c < headers.length; c++) {
      delete sh.cells[maxR + ',' + c];
      delete sh.formats[maxR + ',' + c];
      delete sh.notes[maxR + ',' + c];
    }
    api.recalcAndRender();
    api.scheduleSave();
    renderDataEntryForm();
    toast('Deleted row ' + (UI.formRowIdx + 1));
  }

  // ===== 6. Wire Events & Shortcuts =====
  bind('s10PowerBtn', () => openPowerModal('lookups'));
  bind('s10PowerCloseBtn', () => byId('s10PowerModal')?.classList.add('hidden'));
  document.querySelectorAll('.s10-tab-btn').forEach((b) => {
    b.addEventListener('click', () => switchTab(b.getAttribute('data-s10-tab')));
  });

  bind('s10NrAddBtn', addNamedRange);
  bind('s10InsertFnBtn', () => {
    const tpl = byId('s10FnTemplateSelect')?.value || '';
    const fi = byId('s5FormulaInput');
    if (tpl && fi) {
      fi.value = tpl;
      byId('s10PowerModal')?.classList.add('hidden');
      fi.focus();
      toast('Inserted formula template into formula bar');
    }
  });

  bind('s10WiRunBtn', runWhatIfTable);
  bind('s10WatchAddBtn', watchActiveCell);
  bind('s10WatchOpenBtn', () => { byId('s10WatchPanel')?.classList.remove('hidden'); renderWatchWindow(); });
  bind('s10WatchCloseBtn', () => byId('s10WatchPanel')?.classList.add('hidden'));
  bind('s10WatchRefreshBtn', renderWatchWindow);
  bind('s10TracePrecBtn', () => { byId('s10PowerModal')?.classList.add('hidden'); tracePrecedents(); });
  bind('s10TraceDepBtn', () => { byId('s10PowerModal')?.classList.add('hidden'); traceDependents(); });
  bind('s10TraceErrBtn', () => { byId('s10PowerModal')?.classList.add('hidden'); traceErrors(); });
  bind('s10TraceClearBtn', () => {
    UI.tracePrec.clear(); UI.traceDep.clear(); UI.traceErr.clear(); UI.dupActive = false; UI.dupKeys.clear();
    s5()?.renderVirtualGrid?.();
    toast('Cleared all auditing highlights');
  });
  bind('s10HighlightDupBtn', () => { byId('s10PowerModal')?.classList.add('hidden'); toggleHighlightDuplicates(); });

  bind('s10FlashFillBtn', () => { byId('s10PowerModal')?.classList.add('hidden'); runFlashFill(); });
  bind('s10TtcRunBtn', runTextToColumns);
  bind('s10TransRunBtn', runTranspose);
  bind('s10DedupRunBtn', runMultiColDedup);
  bind('s10CleanTrimBtn', () => runQuickClean('trim'));
  bind('s10CleanNonPrintBtn', () => runQuickClean('nonprint'));
  bind('s10CleanUpperBtn', () => runQuickClean('upper'));
  bind('s10CleanLowerBtn', () => runQuickClean('lower'));
  bind('s10CleanTitleBtn', () => runQuickClean('title'));

  bind('s10FormPrevBtn', () => { UI.formRowIdx = Math.max(1, UI.formRowIdx - 1); renderDataEntryForm(); });
  bind('s10FormNextBtn', () => { UI.formRowIdx++; renderDataEntryForm(); });
  bind('s10FormNewBtn', () => {
    const sh = s5()?.activeSheet?.();
    if (sh) { UI.formRowIdx = getSheetHeadersAndRowCount(sh).maxR + 1; renderDataEntryForm(); }
  });
  bind('s10FormSaveBtn', saveDataEntryForm);
  bind('s10FormDelBtn', deleteDataEntryRow);

  const formCard = byId('s10FormFields');
  if (formCard) {
    let sx = 0, sy = 0;
    formCard.addEventListener('touchstart', (e) => {
      sx = e.touches && e.touches[0] ? e.touches[0].clientX : 0;
      sy = e.touches && e.touches[0] ? e.touches[0].clientY : 0;
    }, { passive: true });
    formCard.addEventListener('touchend', async (e) => {
      const ex = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : sx;
      const ey = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientY : sy;
      if (sx - ex > 90 && Math.abs(ey - sy) < 40) {
        if (window.__sdsDialog && typeof window.__sdsDialog.confirm === 'function') {
          if (!(await window.__sdsDialog.confirm('Delete Row ' + (UI.formRowIdx + 1) + '?', 'Delete Row'))) return;
        }
        deleteDataEntryRow();
      }
    }, { passive: true });
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
      const ws = byId('s5SheetWorkspace');
      if (ws && !ws.classList.contains('hidden')) {
        e.preventDefault();
        runFlashFill();
      }
    }
  });

  window.__sdsExtraCommands = (window.__sdsExtraCommands || []).concat([
    { label: 'Sheet: Power Tools (Lookups, What-If, Cleaning)', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); openPowerModal('lookups'); } },
    { label: 'Sheet: Flash Fill Selection (Ctrl+E)', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); runFlashFill(); } },
    { label: 'Sheet: Trace Formula Errors', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); traceErrors(); } },
    { label: 'Sheet: Toggle Highlight Duplicates', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); toggleHighlightDuplicates(); } },
    { label: 'Sheet: Open Watch Window', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); watchActiveCell(); } },
    { label: 'Sheet: Open Data Entry Form', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); openPowerModal('form'); } },
  ]);

  window.__sdsV6S10 = {
    version: 'v6.0-S10-B10',
    core: C,
    openPowerModal,
    runFlashFill,
    tracePrecedents,
    traceDependents,
    traceErrors,
    toggleHighlightDuplicates,
    renderWatchWindow,
  };
})();
;

/* --- [block 20] id="s11SheetAnalyticsScript" --- */
;
/* ===== v6 Sprint S11 Excel Conditional Formatting, Charts, Stats, Pivot & Protection Pure Core (B11 Hardened) ===== */
(function (root) {
  'use strict';

  function escXml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  // B11-4: Whitespace-only strings, bare commas, or bare % return NaN (never 0)
  function toFiniteNum(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
    if (v === null || v === undefined || v === '') return NaN;
    const rawStr = String(v).trim();
    const isPct = /%$/.test(rawStr);
    const s = rawStr.replace(/%$/, '').replace(/,/g, '').trim();
    if (!s) return NaN;
    const n = Number(s);
    if (!Number.isFinite(n)) return NaN;
    return isPct ? (n / 100) : n;
  }

  // ===== 1. Conditional Formatting, Color Scales & Data Bars =====
  function parseRgbHex(hex) {
    const h = String(hex || '#ffffff').replace('#', '');
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0').slice(0, 6);
    return [parseInt(full.slice(0, 2), 16) || 0, parseInt(full.slice(2, 4), 16) || 0, parseInt(full.slice(4, 6), 16) || 0];
  }

  function hexToRgba(hex, alpha) {
    const rgb = parseRgbHex(hex);
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + alpha + ')';
  }

  function lerpColor(hexA, hexB, t) {
    const clamped = Math.max(0, Math.min(1, t));
    const a = parseRgbHex(hexA), b = parseRgbHex(hexB);
    const r = Math.round(a[0] + (b[0] - a[0]) * clamped);
    const g = Math.round(a[1] + (b[1] - a[1]) * clamped);
    const bl = Math.round(a[2] + (b[2] - a[2]) * clamped);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  function getRangeNumericStats(sh, comp, rule) {
    const vals = [];
    for (let r = rule.r1; r <= rule.r2; r++) {
      for (let c = rule.c1; c <= rule.c2; c++) {
        const k = r + ',' + c;
        const raw = (comp && (k in comp)) ? comp[k] : (sh.cells && sh.cells[k]);
        const n = toFiniteNum(raw);
        if (!Number.isNaN(n)) vals.push(n);
      }
    }
    vals.sort((a, b) => a - b);
    return {
      vals,
      min: vals.length ? vals[0] : 0,
      max: vals.length ? vals[vals.length - 1] : 0,
      mid: vals.length ? vals[Math.floor(vals.length / 2)] : 0,
    };
  }

  function evaluateCondRulesForCell(sh, comp, r, c, statsCache) {
    const rules = (sh && Array.isArray(sh.condRules)) ? sh.condRules : [];
    if (!rules.length) return null;
    const k = r + ',' + c;
    const raw = (comp && (k in comp)) ? comp[k] : (sh.cells && sh.cells[k]);
    const num = toFiniteNum(raw);
    const str = raw == null ? '' : String(raw).toLowerCase();

    let out = null;
    for (let i = 0; i < rules.length; i++) {
      const rule = rules[i];
      if (r < rule.r1 || r > rule.r2 || c < rule.c1 || c > rule.c2) continue;
      if (rule.kind === 'colorScale') {
        if (Number.isNaN(num)) continue;
        const st = (statsCache && statsCache.get(i)) || getRangeNumericStats(sh, comp, rule);
        if (statsCache) statsCache.set(i, st);
        const span = st.max - st.min;
        const t = span === 0 ? 0.5 : (num - st.min) / span;
        const low = rule.lowColor || '#fca5a5', mid = rule.midColor || '#fef08a', high = rule.highColor || '#86efac';
        const bg = t <= 0.5 ? lerpColor(low, mid, t * 2) : lerpColor(mid, high, (t - 0.5) * 2);
        out = Object.assign(out || {}, { bg });
        continue;
      }
      if (rule.kind === 'dataBar') {
        if (Number.isNaN(num)) continue;
        const st = (statsCache && statsCache.get(i)) || getRangeNumericStats(sh, comp, rule);
        if (statsCache) statsCache.set(i, st);
        const maxAbs = Math.max(Math.abs(st.min), Math.abs(st.max), 1e-9);
        const pct = Math.min(100, Math.max(0, (Math.abs(num) / maxAbs) * 100));
        out = Object.assign(out || {}, { dataBarPct: pct, dataBarNeg: num < 0, dataBarColor: num < 0 ? '#f87171' : (rule.barColor || '#60a5fa') });
        continue;
      }
      let hit = false;
      const v1 = toFiniteNum(rule.val1), v2 = toFiniteNum(rule.val2);
      if (rule.op === 'gt') hit = !Number.isNaN(num) && !Number.isNaN(v1) && num > v1;
      else if (rule.op === 'lt') hit = !Number.isNaN(num) && !Number.isNaN(v1) && num < v1;
      else if (rule.op === 'gte') hit = !Number.isNaN(num) && !Number.isNaN(v1) && num >= v1;
      else if (rule.op === 'lte') hit = !Number.isNaN(num) && !Number.isNaN(v1) && num <= v1;
      else if (rule.op === 'eq') hit = (!Number.isNaN(num) && !Number.isNaN(v1)) ? num === v1 : str === String(rule.val1 || '').toLowerCase();
      else if (rule.op === 'neq') hit = (!Number.isNaN(v1)) ? (!Number.isNaN(num) && num !== v1) : (str !== '' && str !== String(rule.val1 || '').toLowerCase());
      else if (rule.op === 'between') hit = !Number.isNaN(num) && !Number.isNaN(v1) && !Number.isNaN(v2) && num >= Math.min(v1, v2) && num <= Math.max(v1, v2);
      else if (rule.op === 'contains') hit = !!rule.val1 && str.includes(String(rule.val1).toLowerCase());
      else if (rule.op === 'topN' || rule.op === 'bottomN') {
        if (!Number.isNaN(num)) {
          const st = (statsCache && statsCache.get(i)) || getRangeNumericStats(sh, comp, rule);
          if (statsCache) statsCache.set(i, st);
          // B11-17: Explicit 0 stays 0 (matches nothing); NaN defaults to 3
          const nCount = Number.isNaN(v1) ? 3 : Math.max(0, Math.trunc(v1));
          if (nCount > 0 && st.vals.length) {
            if (rule.op === 'topN') {
              const thresh = st.vals[Math.max(0, st.vals.length - nCount)];
              hit = num >= thresh;
            } else {
              const thresh = st.vals[Math.min(st.vals.length - 1, nCount - 1)];
              hit = num <= thresh;
            }
          }
        }
      }
      if (hit) {
        out = Object.assign(out || {}, { bg: rule.bg || '#dcfce7', color: rule.color || '#166534' });
      }
    }
    return out;
  }

  // ===== 2. OLS Linear Regression & R^2 =====
  function computeLinearRegression(xs, ys) {
    const n = Math.min((xs || []).length, (ys || []).length);
    if (n < 2) return null;
    let sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (let i = 0; i < n; i++) {
      const x = xs[i], y = ys[i];
      sx += x; sy += y; sxx += x * x; sxy += x * y;
    }
    const denom = n * sxx - sx * sx;
    if (Math.abs(denom) < 1e-12) return null;
    const slope = (n * sxy - sx * sy) / denom;
    const intercept = (sy - slope * sx) / n;
    const yMean = sy / n;
    let ssTot = 0, ssRes = 0;
    for (let i = 0; i < n; i++) {
      const pred = slope * xs[i] + intercept;
      ssTot += (ys[i] - yMean) * (ys[i] - yMean);
      ssRes += (ys[i] - pred) * (ys[i] - pred);
    }
    const r2 = ssTot === 0 ? 1 : Math.max(0, Math.min(1, 1 - ssRes / ssTot));
    return { slope, intercept, r2 };
  }

  function fmtAxisTick(val, span) {
    if (span < 0.1) return val.toFixed(3);
    if (span < 2) return val.toFixed(2);
    if (span < 100) return val.toFixed(1);
    return Math.round(val).toString();
  }

  // ===== 3. Advanced SVG Chart Builders (B11-11, B11-12, B11-18 Hardened) =====
  function buildComboDualAxisSvg(labels, barVals, lineVals, title, showTrendline) {
    const W = 620, H = 340, padL = 56, padR = 56, padT = 42, padB = 54;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const n = Math.max(1, (labels || []).length);
    const bVals = Array.from({ length: n }, (_, i) => (barVals && Number.isFinite(barVals[i])) ? barVals[i] : 0);
    const hasLine = !!(lineVals && lineVals.length > 0);
    const lVals = hasLine ? Array.from({ length: n }, (_, i) => Number.isFinite(lineVals[i]) ? lineVals[i] : 0) : [];

    // B11-11: Derive actual data bounds (never clamp small/negative series to >= 1)
    let bMin = Math.min(0, ...bVals), bMax = Math.max(0, ...bVals);
    if (bMax === bMin) { bMax = bMin + 1; }
    let lMin = hasLine ? Math.min(...lVals) : 0, lMax = hasLine ? Math.max(...lVals) : 1;
    if (lMax === lMin) { lMax = lMin + 1; }
    const bSpan = bMax - bMin;
    const lSpan = lMax - lMin;
    const yLeft = (v) => padT + plotH - ((v - bMin) / bSpan) * plotH;
    const yRight = (v) => padT + plotH - ((v - lMin) / lSpan) * plotH;
    const step = plotW / n;
    const barW = Math.max(8, Math.min(38, step * 0.56));

    const parts = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" style="background:#ffffff;font-family:Inter,system-ui,sans-serif">',
      '<text x="' + (W / 2) + '" y="24" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a">' + escXml(title || 'Combo Bar + Line Chart') + '</text>',
    ];

    for (let t = 0; t <= 4; t++) {
      const y = padT + (plotH * t) / 4;
      const lv = bMax - (bSpan * t) / 4;
      const rv = lMax - (lSpan * t) / 4;
      parts.push('<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#e2e8f0" stroke-width="1"/>');
      parts.push('<text x="' + (padL - 6) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end" font-size="10" fill="#475569">' + fmtAxisTick(lv, bSpan) + '</text>');
      if (hasLine) {
        parts.push('<text x="' + (W - padR + 6) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="start" font-size="10" fill="#d97706">' + fmtAxisTick(rv, lSpan) + '</text>');
      }
    }

    const yZero = yLeft(0);
    for (let i = 0; i < n; i++) {
      const cx = padL + step * (i + 0.5);
      const yv = yLeft(bVals[i]);
      const rectY = Math.min(yv, yZero);
      const rectH = Math.max(1, Math.abs(yZero - yv));
      parts.push('<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + rectY.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + rectH.toFixed(1) + '" rx="3" fill="#4f46e5" opacity="0.85"/>');
      parts.push('<text x="' + cx.toFixed(1) + '" y="' + (H - padB + 16) + '" text-anchor="middle" font-size="10" fill="#334155">' + escXml(String((labels && labels[i]) || '').slice(0, 12)) + '</text>');
    }

    if (hasLine) {
      const pts = lVals.map((v, i) => (padL + step * (i + 0.5)).toFixed(1) + ',' + yRight(v).toFixed(1));
      parts.push('<polyline fill="none" stroke="#f59e0b" stroke-width="2.5" points="' + pts.join(' ') + '"/>');
      lVals.forEach((v, i) => {
        const cx = padL + step * (i + 0.5), cy = yRight(v);
        parts.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="3.5" fill="#d97706" stroke="#fff" stroke-width="1.2"/>');
      });
    }

    if (showTrendline && bVals.length >= 2) {
      const reg = computeLinearRegression(bVals.map((_, i) => i), bVals);
      if (reg) {
        const x1 = padL + step * 0.5, y1 = yLeft(reg.intercept);
        const x2 = padL + step * (n - 0.5), y2 = yLeft(reg.slope * (n - 1) + reg.intercept);
        parts.push('<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#dc2626" stroke-width="2" stroke-dasharray="6,4"/>');
        parts.push('<rect x="' + (W - padR - 135) + '" y="' + (padT + 4) + '" width="130" height="20" rx="4" fill="#fef2f2" stroke="#fca5a5"/>');
        parts.push('<text x="' + (W - padR - 70) + '" y="' + (padT + 17) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#b91c1c">R² = ' + reg.r2.toFixed(4) + '</text>');
      }
    }

    parts.push('</svg>');
    return parts.join('');
  }

  function buildHistogramSvg(values, binCount, title) {
    const nums = (values || []).filter((v) => typeof v === 'number' && Number.isFinite(v));
    const W = 600, H = 320, padL = 50, padR = 24, padT = 40, padB = 50;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    if (!nums.length) {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '"><text x="300" y="160" text-anchor="middle" font-size="13" fill="#64748b">No numeric data for Histogram</text></svg>';
    }
    const min = Math.min(...nums), max = Math.max(...nums);
    // B11-12: Single centered bar when all values are identical (min === max)
    if (min === max) {
      const barW = 80, x = padL + (plotW - barW) / 2;
      return [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" style="background:#ffffff;font-family:Inter,system-ui,sans-serif">',
        '<text x="' + (W / 2) + '" y="24" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a">' + escXml(title || 'Histogram') + '</text>',
        '<rect x="' + x.toFixed(1) + '" y="' + padT + '" width="' + barW + '" height="' + plotH + '" rx="4" fill="#0ea5e9"/>',
        '<text x="' + (W / 2) + '" y="' + (padT - 6) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#0369a1">' + nums.length + '</text>',
        '<text x="' + (W / 2) + '" y="' + (H - padB + 16) + '" text-anchor="middle" font-size="10" fill="#475569">' + min + '</text>',
        '</svg>',
      ].join('');
    }
    const k = Math.max(2, Math.min(20, binCount || Math.ceil(Math.log2(nums.length) + 1)));
    const span = max - min;
    const bw = span / k;
    const bins = new Array(k).fill(0);
    nums.forEach((v) => {
      let bi = Math.floor((v - min) / bw);
      if (bi >= k) bi = k - 1;
      if (bi < 0) bi = 0;
      bins[bi]++;
    });
    const maxFreq = Math.max(1, ...bins);
    const step = plotW / k;

    const parts = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" style="background:#ffffff;font-family:Inter,system-ui,sans-serif">',
      '<text x="' + (W / 2) + '" y="24" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a">' + escXml(title || 'Histogram') + '</text>',
    ];
    for (let i = 0; i < k; i++) {
      const h = (bins[i] / maxFreq) * plotH;
      const x = padL + i * step + 2;
      const y = padT + plotH - h;
      const lbl = fmtAxisTick(min + i * bw, span);
      parts.push('<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + Math.max(4, step - 4).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2" fill="#0ea5e9"/>');
      parts.push('<text x="' + (x + step / 2 - 2).toFixed(1) + '" y="' + (y - 4).toFixed(1) + '" text-anchor="middle" font-size="9" font-weight="700" fill="#0369a1">' + bins[i] + '</text>');
      parts.push('<text x="' + (x + step / 2 - 2).toFixed(1) + '" y="' + (H - padB + 15) + '" text-anchor="middle" font-size="9" fill="#475569">' + lbl + '</text>');
    }
    parts.push('</svg>');
    return parts.join('');
  }

  function buildWaterfallSvg(labels, deltas, title) {
    const W = 620, H = 340, padL = 56, padR = 24, padT = 40, padB = 54;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const items = [];
    let running = 0;
    (deltas || []).forEach((d, i) => {
      const val = Number.isFinite(d) ? d : 0;
      const start = running;
      running += val;
      items.push({ label: String((labels && labels[i]) || ('Step ' + (i + 1))), start, end: running, val, isTotal: false });
    });
    items.push({ label: 'Total', start: 0, end: running, val: running, isTotal: true });

    const allY = [0];
    items.forEach((it) => { allY.push(it.start, it.end); });
    // B11-18: Use Math.max(...allY, 0) so all-negative series don't get padded to +1
    const yMin = Math.min(...allY), yMax = Math.max(...allY, 0);
    const span = (yMax - yMin) || 1;
    const toY = (v) => padT + plotH - ((v - yMin) / span) * plotH;
    const step = plotW / Math.max(1, items.length);
    const barW = Math.max(10, Math.min(44, step * 0.6));

    const parts = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" style="background:#ffffff;font-family:Inter,system-ui,sans-serif">',
      '<text x="' + (W / 2) + '" y="24" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a">' + escXml(title || 'Waterfall / Bridge Chart') + '</text>',
      '<line x1="' + padL + '" y1="' + toY(0).toFixed(1) + '" x2="' + (W - padR) + '" y2="' + toY(0).toFixed(1) + '" stroke="#94a3b8" stroke-width="1"/>',
    ];
    items.forEach((it, i) => {
      const cx = padL + step * (i + 0.5);
      const y1 = toY(it.start), y2 = toY(it.end);
      const rectY = Math.min(y1, y2), rectH = Math.max(2, Math.abs(y2 - y1));
      const fill = it.isTotal ? '#4f46e5' : (it.val >= 0 ? '#10b981' : '#ef4444');
      parts.push('<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + rectY.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + rectH.toFixed(1) + '" rx="3" fill="' + fill + '"/>');
      parts.push('<text x="' + cx.toFixed(1) + '" y="' + (rectY - 4).toFixed(1) + '" text-anchor="middle" font-size="9" font-weight="700" fill="#1e293b">' + fmtAxisTick(it.val, span) + '</text>');
      parts.push('<text x="' + cx.toFixed(1) + '" y="' + (H - padB + 15) + '" text-anchor="middle" font-size="9" fill="#334155">' + escXml(it.label.slice(0, 12)) + '</text>');
      if (i < items.length - 1) {
        const nextX = padL + step * (i + 1.5) - barW / 2;
        parts.push('<line x1="' + (cx + barW / 2).toFixed(1) + '" y1="' + y2.toFixed(1) + '" x2="' + nextX.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#cbd5e1" stroke-dasharray="3,2"/>');
      }
    });
    parts.push('</svg>');
    return parts.join('');
  }

  // ===== 4. Descriptive Statistics & Correlation Matrix (B11-14) =====
  function computeDescriptiveStats(values) {
    const nums = (values || []).filter((v) => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a - b);
    const n = nums.length;
    if (!n) return null;
    const sum = nums.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    const mid = Math.floor(n / 2);
    const median = n % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
    const freq = new Map();
    let mode = null, bestC = 1;
    nums.forEach((x) => { const c = (freq.get(x) || 0) + 1; freq.set(x, c); if (c > bestC) { bestC = c; mode = x; } });
    const ss = nums.reduce((acc, x) => acc + (x - mean) * (x - mean), 0);
    const varP = ss / n;
    const varS = n > 1 ? ss / (n - 1) : NaN;
    const sdP = Math.sqrt(varP);
    const sdS = n > 1 ? Math.sqrt(varS) : NaN;
    let skew = NaN;
    if (n > 2 && sdS > 0) {
      const m3 = nums.reduce((acc, x) => acc + Math.pow((x - mean) / sdS, 3), 0);
      skew = (n / ((n - 1) * (n - 2))) * m3;
    }
    return { count: n, sum, mean, median, mode, min: nums[0], max: nums[n - 1], range: nums[n - 1] - nums[0], varS, varP, sdS, sdP, skew };
  }

  function computeCorrelationMatrix(headers, columns) {
    const k = headers.length;
    const mat = Array.from({ length: k }, () => new Array(k).fill(NaN));
    const pearson = (xs, ys) => {
      const px = [], py = [];
      const len = Math.min(xs.length, ys.length);
      for (let i = 0; i < len; i++) {
        if (typeof xs[i] === 'number' && Number.isFinite(xs[i]) && typeof ys[i] === 'number' && Number.isFinite(ys[i])) {
          px.push(xs[i]); py.push(ys[i]);
        }
      }
      if (px.length < 2) return NaN;
      const mx = px.reduce((a, b) => a + b, 0) / px.length;
      const my = py.reduce((a, b) => a + b, 0) / py.length;
      let num = 0, dx2 = 0, dy2 = 0;
      for (let i = 0; i < px.length; i++) {
        const dx = px[i] - mx, dy = py[i] - my;
        num += dx * dy; dx2 += dx * dx; dy2 += dy * dy;
      }
      const den = Math.sqrt(dx2 * dy2);
      return den === 0 ? NaN : num / den;
    };
    // B11-14: Compute pearson(col[i], col[i]) so zero-variance/empty diagonals cleanly return NaN
    for (let i = 0; i < k; i++) {
      for (let j = 0; j < k; j++) {
        mat[i][j] = pearson(columns[i] || [], columns[j] || []);
      }
    }
    return { headers, matrix: mat };
  }

  // ===== 5. Pivot-Table-Lite (B11-6) & Custom Sort Lists (B11-10) =====
  function aggregateNums(arr, agg) {
    if (!arr.length) return '';
    if (agg === 'COUNT') return arr.filter((v) => v !== null && v !== undefined && String(v).trim() !== '').length;
    const nums = arr.map(toFiniteNum).filter((n) => !Number.isNaN(n));
    if (!nums.length) return '';
    if (agg === 'SUM') return nums.reduce((a, b) => a + b, 0);
    if (agg === 'AVERAGE' || agg === 'AVG') return nums.reduce((a, b) => a + b, 0) / nums.length;
    if (agg === 'MIN') return Math.min(...nums);
    if (agg === 'MAX') return Math.max(...nums);
    return nums.reduce((a, b) => a + b, 0);
  }

  function buildPivotMatrix(headers, rows, rowColIdx, colColIdx, valColIdx, agg) {
    const mode = String(agg || 'SUM').toUpperCase();
    const rowKeys = [], rowSet = new Set();
    const colKeys = [], colSet = new Set();
    const hasColPivot = colColIdx !== null && colColIdx !== undefined && colColIdx >= 0;
    const buckets = new Map();

    for (const row of (rows || [])) {
      const rk = String(row[rowColIdx] == null ? '(Blank)' : row[rowColIdx]).trim() || '(Blank)';
      if (!rowSet.has(rk)) { rowSet.add(rk); rowKeys.push(rk); }
      const ck = hasColPivot ? (String(row[colColIdx] == null ? '(Blank)' : row[colColIdx]).trim() || '(Blank)') : (mode + ' of ' + (headers[valColIdx] || 'Value'));
      if (!colSet.has(ck)) { colSet.add(ck); colKeys.push(ck); }
      const bk = rk + '\u0001' + ck;
      if (!buckets.has(bk)) buckets.set(bk, []);
      buckets.get(bk).push(row[valColIdx]);
    }

    const out = [];
    const headerRow = [headers[rowColIdx] || 'Row Labels'].concat(colKeys);
    if (hasColPivot) headerRow.push('Grand Total');
    out.push(headerRow);

    const colTotals = colKeys.map(() => []);
    const allVals = [];
    for (const rk of rowKeys) {
      const rOut = [rk];
      const rowAll = [];
      colKeys.forEach((ck, ci) => {
        const arr = buckets.get(rk + '\u0001' + ck) || [];
        // B11-6: Empty cross-tab buckets return '' instead of 0
        rOut.push(aggregateNums(arr, mode));
        arr.forEach((v) => { rowAll.push(v); colTotals[ci].push(v); allVals.push(v); });
      });
      if (hasColPivot) rOut.push(aggregateNums(rowAll, mode));
      out.push(rOut);
    }

    const grandRow = ['Grand Total'];
    colTotals.forEach((arr) => grandRow.push(aggregateNums(arr, mode)));
    if (hasColPivot) grandRow.push(aggregateNums(allVals, mode));
    out.push(grandRow);
    return out;
  }

  // B11-10: Alias-mapped presets so 'Jan'/'January' and 'May' share rank 0..11 cleanly
  const CUSTOM_SORT_PRESETS = {
    months: [
      ['january', 'jan'], ['february', 'feb'], ['march', 'mar'], ['april', 'apr'],
      ['may'], ['june', 'jun'], ['july', 'jul'], ['august', 'aug'],
      ['september', 'sep', 'sept'], ['october', 'oct'], ['november', 'nov'], ['december', 'dec'],
    ],
    weekdays: [
      ['monday', 'mon'], ['tuesday', 'tue', 'tues'], ['wednesday', 'wed'],
      ['thursday', 'thu', 'thur', 'thurs'], ['friday', 'fri'], ['saturday', 'sat'], ['sunday', 'sun'],
    ],
    priority: [['critical'], ['urgent'], ['high'], ['medium', 'med'], ['low'], ['none']],
  };

  function sortRowsByCustomList(rows, colIdx, customList) {
    const order = new Map();
    (customList || []).forEach((item, idx) => {
      const aliases = Array.isArray(item) ? item : [item];
      aliases.forEach((al) => {
        const k = String(al || '').trim().toLowerCase();
        if (k && !order.has(k)) order.set(k, idx);
      });
    });
    return (rows || []).map((row, origIdx) => ({ row, origIdx })).sort((a, b) => {
      const va = String(a.row[colIdx] == null ? '' : a.row[colIdx]).trim().toLowerCase();
      const vb = String(b.row[colIdx] == null ? '' : b.row[colIdx]).trim().toLowerCase();
      const ia = order.has(va) ? order.get(va) : Infinity;
      const ib = order.has(vb) ? order.get(vb) : Infinity;
      if (ia !== ib) return ia - ib;
      if (va !== vb) return va < vb ? -1 : 1;
      return a.origIdx - b.origIdx;
    }).map((x) => x.row);
  }

  // ===== 6. Sheet Protection Helpers =====
  function hashPin(pin) {
    const s = 'sds_s11_salt::' + String(pin || '');
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  function isCellProtected(sh, r, c) {
    if (!sh || !sh.protection || !sh.protection.enabled) return false;
    const k = r + ',' + c;
    const unlocked = sh.protection.unlocked || {};
    if (unlocked[k]) return false;
    const lockedOnly = sh.protection.lockedOnly || null;
    if (lockedOnly) return !!lockedOnly[k];
    return true;
  }

  root.__sdsV6S11Core = {
    escXml,
    toFiniteNum,
    parseRgbHex,
    hexToRgba,
    lerpColor,
    evaluateCondRulesForCell,
    computeLinearRegression,
    buildComboDualAxisSvg,
    buildHistogramSvg,
    buildWaterfallSvg,
    computeDescriptiveStats,
    computeCorrelationMatrix,
    buildPivotMatrix,
    CUSTOM_SORT_PRESETS,
    sortRowsByCustomList,
    hashPin,
    isCellProtected,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== v6 Sprint S11 Excel Charts, Conditional Formatting, Pivot & Protection UI Controller (B11 Hardened) ===== */
(function () {
  'use strict';

  const C = window.__sdsV6S11Core;
  if (!C) return;

  const byId = (id) => document.getElementById(id);
  const bind = (id, fn) => { const el = byId(id); if (el) el.addEventListener('click', fn); };
  const s5 = () => window.__sdsV6S5;

  let lastSvg = '';
  // B11-5: Per-render cache keyed on (sh, comp) so conditional formatting is O(N) once per render, not O(V*N log N)
  let cfCacheSheet = null, cfCacheComp = null, cfStatsCache = new Map();

  function toast(msg) {
    if (window.__studioBridge && typeof window.__studioBridge.showToast === 'function') {
      window.__studioBridge.showToast(msg);
    }
  }

  function getSel() {
    const sel = s5()?.getState?.()?.sel || { r1: 0, c1: 0, r2: 0, c2: 0 };
    return {
      r1: Math.min(sel.r1, sel.r2), r2: Math.max(sel.r1, sel.r2),
      c1: Math.min(sel.c1, sel.c2), c2: Math.max(sel.c1, sel.c2),
    };
  }

  function getComp(sh) {
    const st = s5()?.getState?.();
    return (sh && st && st.computed && st.computed[sh.id]) || {};
  }

  function cellVal(sh, comp, r, c) {
    const k = r + ',' + c;
    return (k in comp) ? comp[k] : (sh.cells && sh.cells[k]);
  }

  function colLabel(c) {
    let n = c + 1, s = '';
    while (n > 0) { const rem = (n - 1) % 26; s = String.fromCharCode(65 + rem) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }

  // ===== DecorateCell Wrapper (B11-5 statsCache + B11-15 rgba + B11-16 clean reset) =====
  if (window.__sdsV6S6 && typeof window.__sdsV6S6.decorateCell === 'function') {
    const prevDecorate = window.__sdsV6S6.decorateCell;
    window.__sdsV6S6.decorateCell = function (el, sh, r, c, val, colLeft, rowTop, getColW, getRowH) {
      prevDecorate(el, sh, r, c, val, colLeft, rowTop, getColW, getRowH);
      const k = r + ',' + c;
      const comp = getComp(sh);
      if (sh !== cfCacheSheet || comp !== cfCacheComp) {
        cfCacheSheet = sh;
        cfCacheComp = comp;
        cfStatsCache = new Map();
      }

      el.classList.remove('s11-acct-double', 's11-locked-cell', 's11-prog-cell');
      el.style.backgroundImage = '';
      if (el.dataset.s11Bg) { el.style.backgroundColor = ''; delete el.dataset.s11Bg; }
      if (el.dataset.s11Col) { el.style.color = ''; delete el.dataset.s11Col; }

      const cf = C.evaluateCondRulesForCell(sh, comp, r, c, cfStatsCache);
      if (cf) {
        if (cf.bg) { el.style.backgroundColor = cf.bg; el.dataset.s11Bg = '1'; }
        if (cf.color) { el.style.color = cf.color; el.dataset.s11Col = '1'; }
        if (cf.dataBarPct != null) {
          const barRgba = C.hexToRgba(cf.dataBarColor, 0.22);
          el.style.backgroundImage = 'linear-gradient(90deg, ' + barRgba + ' ' + cf.dataBarPct.toFixed(1) + '%, transparent ' + cf.dataBarPct.toFixed(1) + '%)';
        }
      }

      const fmt = sh.formats && sh.formats[k];
      if (fmt && fmt.acctDouble) el.classList.add('s11-acct-double');
      if (fmt && fmt.progressBar) {
        const n = C.toFiniteNum(val);
        if (!Number.isNaN(n)) {
          const pct = Math.max(0, Math.min(100, (n <= 1 && n >= 0 && String(sh.cells[k] || '').includes('%')) ? n * 100 : (n <= 1 && n > 0 ? n * 100 : n)));
          el.classList.add('s11-prog-cell');
          el.style.backgroundImage = 'linear-gradient(90deg, rgba(16,185,129,0.28) ' + pct.toFixed(1) + '%, #f1f5f9 ' + pct.toFixed(1) + '%)';
        }
      }
      if (C.isCellProtected(sh, r, c)) {
        el.classList.add('s11-locked-cell');
      }
    };
  }

  function isCellEditBlocked(sh, r, c, silent) {
    if (C.isCellProtected(sh, r, c)) {
      if (!silent) toast('Cell ' + colLabel(c) + (r + 1) + ' is protected. Unlock sheet or cell in Analytics → Protect.');
      return true;
    }
    return false;
  }

  function isRangeEditBlocked(sh, r1, c1, r2, c2) {
    if (!sh || !sh.protection || !sh.protection.enabled) return false;
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) {
        if (C.isCellProtected(sh, r, c)) {
          toast('Blocked: range includes protected cell ' + colLabel(c) + (r + 1));
          return true;
        }
      }
    }
    return false;
  }

  // ===== Tab Switching =====
  function switchTab(name) {
    document.querySelectorAll('.s11-tab-btn').forEach((b) => {
      const on = b.getAttribute('data-s11-tab') === name;
      b.classList.toggle('bg-indigo-600', on);
      b.classList.toggle('text-white', on);
      b.classList.toggle('bg-slate-100', !on);
      b.classList.toggle('text-slate-700', !on);
    });
    document.querySelectorAll('.s11-tab-pane').forEach((p) => {
      p.classList.toggle('hidden', p.getAttribute('data-s11-pane') !== name);
    });
    if (name === 'cond') renderRulesList();
    if (name === 'pivot') renderPivotSelectorsAndKpis();
    if (name === 'protect') renderProtectStatus();
  }

  function openAnalyticsModal(tab) {
    switchTab(tab || 'cond');
    byId('s11AnalyticsModal')?.classList.remove('hidden');
  }

  // ===== 1. Conditional Formatting & Cell Visuals =====
  function renderRulesList() {
    const sh = s5()?.activeSheet?.();
    const list = byId('s11RulesList');
    if (!sh || !list) return;
    sh.condRules = sh.condRules || [];
    list.innerHTML = '';
    if (!sh.condRules.length) {
      const d = document.createElement('div');
      d.className = 'text-xs text-slate-400 italic p-2';
      d.textContent = 'No conditional formatting rules on this sheet.';
      list.appendChild(d);
      return;
    }
    sh.condRules.forEach((rule, idx) => {
      const row = document.createElement('div');
      row.className = 'flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50 text-xs';
      const rng = colLabel(rule.c1) + (rule.r1 + 1) + ':' + colLabel(rule.c2) + (rule.r2 + 1);
      const txt = document.createElement('span');
      txt.textContent = rng + ' · ' + (rule.kind === 'colorScale' ? '3-Color Scale' : (rule.kind === 'dataBar' ? 'Data Bars' : (rule.op + ' ' + (rule.val1 || '') + (rule.val2 ? ('–' + rule.val2) : ''))));
      const del = document.createElement('button');
      del.type = 'button'; del.className = 's5-btn text-rose-600'; del.textContent = 'Delete';
      del.onclick = () => {
        s5().pushUndoSnapshot('Delete Cond Rule');
        sh.condRules.splice(idx, 1);
        cfCacheComp = null;
        s5().renderVirtualGrid();
        s5().scheduleSave();
        renderRulesList();
      };
      row.append(txt, del);
      list.appendChild(row);
    });
  }

  function addCondRule(kind) {
    const api = s5(), sh = api?.activeSheet?.();
    if (!sh) return;
    const b = getSel();
    api.pushUndoSnapshot('Add Conditional Rule');
    sh.condRules = sh.condRules || [];
    if (kind === 'colorScale') {
      sh.condRules.push({ kind: 'colorScale', r1: b.r1, c1: b.c1, r2: b.r2, c2: b.c2, lowColor: '#fca5a5', midColor: '#fef08a', highColor: '#86efac' });
    } else if (kind === 'dataBar') {
      sh.condRules.push({ kind: 'dataBar', r1: b.r1, c1: b.c1, r2: b.r2, c2: b.c2, barColor: '#3b82f6' });
    } else {
      const op = byId('s11CfOp')?.value || 'gt';
      const val1 = (byId('s11CfVal1')?.value || '').trim();
      const val2 = (byId('s11CfVal2')?.value || '').trim();
      const preset = byId('s11CfStyle')?.value || 'green';
      const styles = {
        green: { bg: '#dcfce7', color: '#166534' },
        red: { bg: '#fee2e2', color: '#991b1b' },
        amber: { bg: '#fef3c7', color: '#92400e' },
        blue: { bg: '#dbeafe', color: '#1e40af' },
      };
      const st = styles[preset] || styles.green;
      sh.condRules.push({ kind: 'rule', op, val1, val2, bg: st.bg, color: st.color, r1: b.r1, c1: b.c1, r2: b.r2, c2: b.c2 });
    }
    cfCacheComp = null;
    api.renderVirtualGrid();
    api.scheduleSave();
    renderRulesList();
    toast('Applied conditional formatting');
  }

  function toggleFormatFlag(flagName, label) {
    const api = s5(), sh = api?.activeSheet?.();
    if (!sh) return;
    const b = getSel();
    api.pushUndoSnapshot('Toggle ' + label);
    sh.formats = sh.formats || {};
    const firstK = b.r1 + ',' + b.c1;
    const nextVal = !(sh.formats[firstK] && sh.formats[firstK][flagName]);
    for (let r = b.r1; r <= b.r2; r++) {
      for (let c = b.c1; c <= b.c2; c++) {
        const k = r + ',' + c;
        sh.formats[k] = Object.assign({}, sh.formats[k] || {}, { [flagName]: nextVal });
      }
    }
    api.renderVirtualGrid();
    api.scheduleSave();
    toast((nextVal ? 'Enabled ' : 'Cleared ') + label);
  }

  // ===== 2. Advanced SVG Charts & Stats (B11-8 Numeric Row-1 Detection) =====
  function renderChartPreview(svgStr) {
    lastSvg = svgStr;
    const box = byId('s11ChartPreview');
    if (box) box.innerHTML = svgStr;
  }

  function generateSelectedChart() {
    const sh = s5()?.activeSheet?.();
    if (!sh) return;
    const b = getSel(), comp = getComp(sh);
    const type = byId('s11ChartType')?.value || 'combo';
    const title = (byId('s11ChartTitle')?.value || '').trim() || (type.toUpperCase() + ' Chart');
    const trend = !!byId('s11ChartTrendChk')?.checked;

    if (type === 'histogram') {
      const vals = [];
      for (let r = b.r1; r <= b.r2; r++) {
        for (let c = b.c1; c <= b.c2; c++) {
          const n = C.toFiniteNum(cellVal(sh, comp, r, c));
          if (!Number.isNaN(n)) vals.push(n);
        }
      }
      const bins = parseInt(byId('s11HistBins')?.value || '0', 10) || 0;
      renderChartPreview(C.buildHistogramSvg(vals, bins, title));
      toast('Rendered Histogram (' + vals.length + ' values)');
      return;
    }

    const labels = [], s1 = [], s2 = [];
    for (let r = b.r1; r <= b.r2; r++) {
      const v0 = cellVal(sh, comp, r, b.c1);
      const v1 = b.c2 >= b.c1 + 1 ? C.toFiniteNum(cellVal(sh, comp, r, b.c1 + 1)) : C.toFiniteNum(v0);
      if (r === b.r1 && Number.isNaN(v1)) continue;
      labels.push(b.c2 >= b.c1 + 1 ? String(v0 ?? ('R' + (r + 1))) : ('R' + (r + 1)));
      s1.push(Number.isNaN(v1) ? 0 : v1);
      if (b.c2 >= b.c1 + 2) {
        const v2 = C.toFiniteNum(cellVal(sh, comp, r, b.c1 + 2));
        s2.push(Number.isNaN(v2) ? 0 : v2);
      }
    }
    if (type === 'waterfall') renderChartPreview(C.buildWaterfallSvg(labels, s1, title));
    else renderChartPreview(C.buildComboDualAxisSvg(labels, s1, s2, title, trend));
    toast('Rendered ' + type + ' chart');
  }

  function runDescriptiveStatsToSheet() {
    const api = s5(), wb = api?.activeWb?.(), sh = api?.activeSheet?.();
    if (!wb || !sh) return;
    const b = getSel(), comp = getComp(sh);
    const nums = [];
    for (let r = b.r1; r <= b.r2; r++) {
      for (let c = b.c1; c <= b.c2; c++) {
        const n = C.toFiniteNum(cellVal(sh, comp, r, c));
        if (!Number.isNaN(n)) nums.push(n);
      }
    }
    const st = C.computeDescriptiveStats(nums);
    if (!st) { toast('Select numeric cells first'); return; }
    api.pushUndoSnapshot('Descriptive Stats');
    const newSh = api.makeSheet('Stats_' + (wb.sheets.length + 1));
    const rows = [
      ['Metric', 'Value'],
      ['Count', st.count],
      ['Sum', st.sum],
      ['Mean', st.mean],
      ['Median', st.median],
      ['Mode', st.mode == null ? 'N/A' : st.mode],
      ['Std Dev (Sample)', Number.isNaN(st.sdS) ? 'N/A' : st.sdS],
      ['Std Dev (Pop)', st.sdP],
      ['Variance (Sample)', Number.isNaN(st.varS) ? 'N/A' : st.varS],
      ['Min', st.min],
      ['Max', st.max],
      ['Range', st.range],
      ['Skewness', Number.isNaN(st.skew) ? 'N/A' : st.skew],
    ];
    rows.forEach((rw, r) => rw.forEach((v, c) => { newSh.cells[r + ',' + c] = String(v); }));
    wb.sheets.push(newSh);
    wb.activeSheetId = newSh.id;
    api.renderWorkbookControls();
    api.recalcAndRender();
    api.scheduleSave();
    toast('Created Descriptive Stats sheet');
  }

  function runCorrelationMatrix() {
    const api = s5(), wb = api?.activeWb?.(), sh = api?.activeSheet?.();
    if (!wb || !sh) return;
    const b = getSel(), comp = getComp(sh);
    if (b.c2 - b.c1 < 1) { toast('Select at least 2 numeric columns for Correlation Matrix'); return; }
    // B11-8: Only treat first row as headers if at least one cell in b.r1 is non-numeric
    let firstRowAllNumeric = true;
    for (let c = b.c1; c <= b.c2; c++) {
      if (Number.isNaN(C.toFiniteNum(cellVal(sh, comp, b.r1, c)))) { firstRowAllNumeric = false; break; }
    }
    const dataStartR = firstRowAllNumeric ? b.r1 : (b.r1 + 1);
    const headers = [], cols = [];
    for (let c = b.c1; c <= b.c2; c++) {
      const h = firstRowAllNumeric ? ('Col ' + colLabel(c)) : (String(cellVal(sh, comp, b.r1, c) ?? '').trim() || ('Col ' + colLabel(c)));
      headers.push(h);
      const col = [];
      for (let r = dataStartR; r <= b.r2; r++) col.push(C.toFiniteNum(cellVal(sh, comp, r, c)));
      cols.push(col);
    }
    const res = C.computeCorrelationMatrix(headers, cols);
    const box = byId('s11ChartPreview');
    if (box) {
      box.innerHTML = '';
      const tbl = document.createElement('table');
      tbl.className = 'w-full text-[11px] border-collapse';
      const thead = document.createElement('tr');
      const blank = document.createElement('th'); blank.className = 'border p-1 bg-slate-100'; thead.appendChild(blank);
      res.headers.forEach((h) => { const th = document.createElement('th'); th.className = 'border p-1 bg-slate-100 font-bold'; th.textContent = h; thead.appendChild(th); });
      tbl.appendChild(thead);
      res.matrix.forEach((row, i) => {
        const tr = document.createElement('tr');
        const th = document.createElement('th'); th.className = 'border p-1 bg-slate-100 font-bold text-left'; th.textContent = res.headers[i]; tr.appendChild(th);
        row.forEach((v) => {
          const td = document.createElement('td');
          td.className = 'border p-1 text-center font-mono';
          if (Number.isNaN(v)) { td.textContent = '—'; }
          else {
            td.textContent = v.toFixed(2);
            const t = (v + 1) / 2;
            td.style.backgroundColor = t <= 0.5 ? C.lerpColor('#fca5a5', '#ffffff', t * 2) : C.lerpColor('#ffffff', '#60a5fa', (t - 0.5) * 2);
          }
          tr.appendChild(td);
        });
        tbl.appendChild(tr);
      });
      box.appendChild(tbl);
    }
    api.pushUndoSnapshot('Correlation Matrix');
    const newSh = api.makeSheet('Corr_' + (wb.sheets.length + 1));
    res.headers.forEach((h, i) => { newSh.cells['0,' + (i + 1)] = h; newSh.cells[(i + 1) + ',0'] = h; });
    res.matrix.forEach((row, i) => row.forEach((v, j) => {
      newSh.cells[(i + 1) + ',' + (j + 1)] = Number.isNaN(v) ? '' : v.toFixed(4);
    }));
    wb.sheets.push(newSh);
    api.renderWorkbookControls();
    api.scheduleSave();
    toast('Generated Correlation Matrix heatmap & sheet');
  }

  // ===== 3. Pivot-Table-Lite, Custom Sort (B11-1 + B11-7) & Multi-Sheet Dashboard (B11-13) =====
  function getActiveTableData() {
    const sh = s5()?.activeSheet?.();
    if (!sh) return { headers: [], rows: [], maxC: 0, maxR: 0 };
    const comp = getComp(sh);
    let maxR = 0, maxC = 0;
    Object.keys(sh.cells || {}).forEach((k) => {
      if (!String(sh.cells[k] || '').trim()) return;
      const [r, c] = k.split(',').map(Number);
      if (r > maxR) maxR = r;
      if (c > maxC) maxC = c;
    });
    const headers = [];
    for (let c = 0; c <= maxC; c++) headers.push(String(cellVal(sh, comp, 0, c) ?? '').trim() || ('Col ' + colLabel(c)));
    const rows = [];
    for (let r = 1; r <= maxR; r++) {
      const rw = [];
      let nonEmpty = false;
      for (let c = 0; c <= maxC; c++) {
        const v = cellVal(sh, comp, r, c);
        if (v !== '' && v != null) nonEmpty = true;
        rw.push(v == null ? '' : v);
      }
      const firstCellStr = String(rw[0] ?? '').trim();
      if (nonEmpty && !/^(grand\s+)?total\b|^subtotal\b/i.test(firstCellStr)) rows.push(rw);
    }
    return { headers, rows, maxC, maxR };
  }

  function renderPivotSelectorsAndKpis() {
    const wb = s5()?.activeWb?.();
    const { headers, rows } = getActiveTableData();
    const rowSel = byId('s11PivRowCol'), colSel = byId('s11PivColCol'), valSel = byId('s11PivValCol'), sortSel = byId('s11CsortCol');
    if (rowSel && colSel && valSel && sortSel) {
      [rowSel, valSel, sortSel].forEach((s) => { s.innerHTML = ''; });
      colSel.innerHTML = '<option value="-1">(None — 1D Pivot)</option>';
      headers.forEach((h, i) => {
        rowSel.add(new Option(h, String(i)));
        colSel.add(new Option(h, String(i)));
        valSel.add(new Option(h, String(i)));
        sortSel.add(new Option(h, String(i)));
      });
      if (headers.length > 1) {
        let numIdx = headers.length - 1;
        for (let ci = headers.length - 1; ci >= 1; ci--) {
          const sampleVals = (rows || []).slice(0, 10).map((rw) => rw[ci]).filter((v) => v !== '' && v != null);
          if (sampleVals.length && sampleVals.every((v) => Number.isFinite(Number(v)))) { numIdx = ci; break; }
        }
        valSel.selectedIndex = numIdx;
      }
    }
    const kpi = byId('s11WbKpis');
    if (kpi && wb) {
      let cells = 0, formulas = 0, errs = 0;
      const st = s5()?.getState?.();
      (wb.sheets || []).forEach((s) => {
        Object.keys(s.cells || {}).forEach((k) => {
          const v = s.cells[k];
          if (String(v || '').trim()) cells++;
          if (typeof v === 'string' && v.startsWith('=')) formulas++;
        });
        const cm = (st && st.computed && st.computed[s.id]) || {};
        Object.keys(cm).forEach((k) => { if (typeof cm[k] === 'string' && cm[k].startsWith('#')) errs++; });
      });
      kpi.textContent = wb.sheets.length + ' sheets · ' + cells + ' cells · ' + formulas + ' formulas · ' + errs + ' errors';
    }
  }

  function runPivotTableLite() {
    const api = s5(), wb = api?.activeWb?.(), sh = api?.activeSheet?.();
    if (!wb || !sh) return;
    const { headers, rows } = getActiveTableData();
    if (!rows.length) { toast('Active sheet needs header row + data rows'); return; }
    const rIdx = parseInt(byId('s11PivRowCol')?.value || '0', 10);
    const cIdx = parseInt(byId('s11PivColCol')?.value || '-1', 10);
    const vIdx = parseInt(byId('s11PivValCol')?.value || '0', 10);
    const agg = byId('s11PivAgg')?.value || 'SUM';
    const mat = C.buildPivotMatrix(headers, rows, rIdx, cIdx >= 0 ? cIdx : null, vIdx, agg);
    api.pushUndoSnapshot('Pivot Table');
    const newSh = api.makeSheet('Pivot_' + (wb.sheets.length + 1));
    mat.forEach((rw, r) => rw.forEach((v, c) => { if (v !== '') newSh.cells[r + ',' + c] = String(v); }));
    wb.sheets.push(newSh);
    wb.activeSheetId = newSh.id;
    api.renderWorkbookControls();
    api.recalcAndRender();
    api.scheduleSave();
    byId('s11AnalyticsModal')?.classList.add('hidden');
    toast('Created Pivot Table (' + (mat.length - 2) + ' groups)');
  }

  function runCustomSort() {
    const api = s5(), sh = api?.activeSheet?.();
    if (!sh) return;
    const colIdx = parseInt(byId('s11CsortCol')?.value || '0', 10);
    const preset = byId('s11CsortPreset')?.value || 'months';
    const customText = (byId('s11CsortCustom')?.value || '').trim();
    const list = preset === 'custom' ? customText.split(',').map((s) => s.trim()).filter(Boolean) : (C.CUSTOM_SORT_PRESETS[preset] || []);
    if (!list.length) { toast('Provide a custom sort list'); return; }
    let maxR = 0, maxC = 0;
    Object.keys(sh.cells || {}).forEach((k) => {
      if (!String(sh.cells[k] || '').trim()) return;
      const [r, c] = k.split(',').map(Number);
      if (r > maxR) maxR = r;
      if (c > maxC) maxC = c;
    });
    if (maxR < 2) { toast('Need at least 2 data rows below header'); return; }
    // B11-1: Respect Sheet Protection before sorting
    if (isRangeEditBlocked(sh, 1, 0, maxR, maxC)) return;
    const comp = getComp(sh);
    sh.formats = sh.formats || {};
    sh.notes = sh.notes || {};
    sh.styles = sh.styles || {};
    const rowObjs = [];
    for (let r = 1; r <= maxR; r++) {
      const cells = [], fmts = [], notes = [], styles = [], disp = [];
      for (let c = 0; c <= maxC; c++) {
        const k = r + ',' + c;
        cells.push(sh.cells[k]);
        fmts.push(sh.formats[k] ? Object.assign({}, sh.formats[k]) : null);
        notes.push(sh.notes[k] !== undefined ? sh.notes[k] : undefined);
        styles.push(sh.styles[k] ? Object.assign({}, sh.styles[k]) : null);
        disp.push(cellVal(sh, comp, r, c));
      }
      rowObjs.push({ cells, fmts, notes, styles, key: disp[colIdx] });
    }
    const sorted = C.sortRowsByCustomList(rowObjs.map((o, i) => [o.key, i]), 0, list).map((pair) => rowObjs[pair[1]]);
    api.pushUndoSnapshot('Custom Sort');
    // B11-7: Move cells, formats, notes, and S6 styles in lockstep
    for (let r = 1; r <= maxR; r++) {
      const obj = sorted[r - 1];
      for (let c = 0; c <= maxC; c++) {
        const k = r + ',' + c;
        if (obj.cells[c] === undefined) delete sh.cells[k]; else sh.cells[k] = obj.cells[c];
        if (obj.fmts[c]) sh.formats[k] = obj.fmts[c]; else delete sh.formats[k];
        if (obj.notes[c] !== undefined) sh.notes[k] = obj.notes[c]; else delete sh.notes[k];
        if (obj.styles[c]) sh.styles[k] = obj.styles[c]; else delete sh.styles[k];
      }
    }
    api.recalcAndRender();
    api.scheduleSave();
    byId('s11AnalyticsModal')?.classList.add('hidden');
    toast('Sorted rows by custom list');
  }

  function buildMultiSheetDashboard() {
    const api = s5(), wb = api?.activeWb?.();
    if (!wb) return;
    let dash = wb.sheets.find((s) => s.name === 'Dashboard');
    if (dash && window.__sdsV6S11?.isRangeEditBlocked?.(dash, 0, 0, 999, 51)) return;
    api.pushUndoSnapshot('Multi-Sheet Dashboard');
    if (!dash) { dash = api.makeSheet('Dashboard'); wb.sheets.unshift(dash); }
    else { dash.cells = {}; }
    dash.cells['0,0'] = 'Sheet Name';
    dash.cells['0,1'] = 'Populated Cells';
    dash.cells['0,2'] = 'Formulas';
    dash.cells['0,3'] = 'Col B Rollup (=SUM)';
    let row = 1;
    wb.sheets.forEach((s) => {
      if (s.id === dash.id) return;
      const keys = Object.keys(s.cells || {}).filter((k) => String(s.cells[k] || '').trim());
      const fCnt = keys.filter((k) => typeof s.cells[k] === 'string' && s.cells[k].startsWith('=')).length;
      // B11-13: Compute actual maxRow per sheet and quote digit-leading or special sheet names
      let shMaxR = 2;
      keys.forEach((k) => { const rr = Number(k.split(',')[0]) + 1; if (rr > shMaxR) shMaxR = rr; });
      const safeName = !/^[A-Za-z_][A-Za-z0-9_]*$/.test(s.name) ? ("'" + s.name.replace(/'/g, "''") + "'") : s.name;
      dash.cells[row + ',0'] = s.name;
      dash.cells[row + ',1'] = String(keys.length);
      dash.cells[row + ',2'] = String(fCnt);
      dash.cells[row + ',3'] = '=SUM(' + safeName + '!B2:B' + shMaxR + ')';
      row++;
    });
    dash.cells[row + ',0'] = 'TOTAL';
    dash.cells[row + ',1'] = '=SUM(B2:B' + row + ')';
    dash.cells[row + ',2'] = '=SUM(C2:C' + row + ')';
    dash.cells[row + ',3'] = '=SUM(D2:D' + row + ')';
    wb.activeSheetId = dash.id;
    api.renderWorkbookControls();
    api.recalcAndRender();
    api.scheduleSave();
    byId('s11AnalyticsModal')?.classList.add('hidden');
    toast('Built Multi-Sheet Summary Dashboard');
  }

  // ===== 4. Sheet Protection (B11-2 & B11-3 Hardened) & Print-Ready PDF (B11-9) =====
  function verifyExistingPin(sh) {
    if (sh && sh.protection && sh.protection.enabled && sh.protection.pinHash) {
      const pin = (byId('s11ProtPinInput')?.value || '').trim();
      if (C.hashPin(pin) !== sh.protection.pinHash) {
        toast('Enter the active sheet passcode first');
        return false;
      }
    }
    return true;
  }

  function renderProtectStatus() {
    const sh = s5()?.activeSheet?.();
    const badge = byId('s11ProtStatus');
    const btn = byId('s11ProtToggleBtn');
    if (!sh || !badge || !btn) return;
    const on = !!(sh.protection && sh.protection.enabled);
    badge.textContent = on ? (sh.protection.lockedOnly ? 'PROTECTED (formulas locked)' : 'PROTECTED (locked cells guarded)') : 'Unprotected (all cells editable)';
    badge.className = 'text-xs font-bold ' + (on ? 'text-emerald-700' : 'text-slate-500');
    btn.textContent = on ? '🔓 Unprotect Sheet' : '🔒 Protect Sheet';
  }

  function toggleSheetProtection() {
    const api = s5(), sh = api?.activeSheet?.();
    if (!sh) return;
    const pin = (byId('s11ProtPinInput')?.value || '').trim();
    sh.protection = sh.protection || { enabled: false, pinHash: '', unlocked: {} };
    if (sh.protection.enabled) {
      if (!verifyExistingPin(sh)) return;
      sh.protection.enabled = false;
      toast('Sheet unprotected');
    } else {
      sh.protection.enabled = true;
      sh.protection.pinHash = pin ? C.hashPin(pin) : '';
      toast('Sheet protected' + (pin ? ' with passcode' : ''));
    }
    if (byId('s11ProtPinInput')) byId('s11ProtPinInput').value = '';
    api.renderVirtualGrid();
    api.scheduleSave();
    renderProtectStatus();
  }

  function markSelectionLock(unlock) {
    const api = s5(), sh = api?.activeSheet?.();
    if (!sh) return;
    if (!verifyExistingPin(sh)) return;
    const b = getSel();
    sh.protection = sh.protection || { enabled: false, pinHash: '', unlocked: {} };
    sh.protection.unlocked = sh.protection.unlocked || {};
    // B11-3: Preserve lockedOnly mode instead of wiping it to null
    for (let r = b.r1; r <= b.r2; r++) {
      for (let c = b.c1; c <= b.c2; c++) {
        const k = r + ',' + c;
        if (sh.protection.lockedOnly) {
          if (unlock) delete sh.protection.lockedOnly[k];
          else sh.protection.lockedOnly[k] = true;
        } else {
          if (unlock) sh.protection.unlocked[k] = true;
          else delete sh.protection.unlocked[k];
        }
      }
    }
    api.renderVirtualGrid();
    api.scheduleSave();
    toast((unlock ? 'Unlocked ' : 'Locked ') + 'selected range');
  }

  function lockAllFormulaCellsOnly() {
    const api = s5(), sh = api?.activeSheet?.();
    if (!sh) return;
    // B11-2: Verify existing passcode before overwriting protection state
    if (!verifyExistingPin(sh)) return;
    const lockedOnly = {};
    let cnt = 0;
    Object.keys(sh.cells || {}).forEach((k) => {
      if (typeof sh.cells[k] === 'string' && sh.cells[k].startsWith('=')) {
        lockedOnly[k] = true; cnt++;
      }
    });
    const pin = (byId('s11ProtPinInput')?.value || '').trim();
    const keepHash = (sh.protection && sh.protection.pinHash) ? sh.protection.pinHash : (pin ? C.hashPin(pin) : '');
    sh.protection = { enabled: true, pinHash: keepHash, unlocked: {}, lockedOnly };
    api.renderVirtualGrid();
    api.scheduleSave();
    renderProtectStatus();
    toast('Protected ' + cnt + ' formula cell(s); data cells remain editable');
  }

  async function exportPrintReadySheetPdf() {
    try {
      if (!window.PDFLib) { toast('PDFLib unavailable'); return; }
      const sh = s5()?.activeSheet?.();
      if (!sh) return;
      const comp = getComp(sh);
      const landscape = (byId('s11PrintOrient')?.value || 'landscape') === 'landscape';
      const gridlines = !!byId('s11PrintGridChk')?.checked;
      const centerH = !!byId('s11PrintCenterHChk')?.checked;
      const centerV = !!byId('s11PrintCenterVChk')?.checked;
      const fitWidth = !!byId('s11PrintFitWChk')?.checked;

      let maxR = 0, maxC = 0;
      Object.keys(sh.cells || {}).forEach((k) => {
        if (!String(sh.cells[k] || '').trim()) return;
        const [r, c] = k.split(',').map(Number);
        if (r > maxR) maxR = r;
        if (c > maxC) maxC = c;
      });
      // B11-9: Filter out hidden rows + track truncation warnings
      const visibleRows = [];
      for (let r = 0; r <= maxR; r++) {
        if (window.__sdsV6S6 && typeof window.__sdsV6S6.isRowHidden === 'function' && window.__sdsV6S6.isRowHidden(sh, r)) continue;
        visibleRows.push(r);
      }
      const truncatedCols = (maxC + 1) > 20;
      const truncatedRows = visibleRows.length > 250;
      const nCols = Math.max(1, Math.min(20, maxC + 1));
      const rowsToPrint = visibleRows.slice(0, 250);
      if (!rowsToPrint.length) rowsToPrint.push(0);

      const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
      const pdfDoc = await PDFDocument.create();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const PW = landscape ? 842 : 595, PH = landscape ? 595 : 842, M = 36;
      const availW = PW - M * 2, availH = PH - M * 2 - 28;
      const colW = fitWidth ? (availW / nCols) : Math.min(110, availW / nCols);
      const tableW = colW * nCols;
      const rowH = 18;
      const rowsPerPage = Math.max(1, Math.floor(availH / rowH));
      const totalPages = Math.max(1, Math.ceil(rowsToPrint.length / rowsPerPage));

      const toWinAnsi = (v) => String(v == null ? '' : v)
        .replace(/\u20B9/g, 'Rs.')
        .replace(/[\u2013\u2014]/g, '-')
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');

      const clipToWidth = (txt, fnt, size, maxW) => {
        let s = toWinAnsi(txt);
        if (fnt.widthOfTextAtSize(s, size) <= maxW) return s;
        while (s.length > 1 && fnt.widthOfTextAtSize(s + '...', size) > maxW) s = s.slice(0, -1);
        return s + (s.length > 0 ? '...' : '');
      };

      for (let p = 0; p < totalPages; p++) {
        const page = pdfDoc.addPage([PW, PH]);
        const slice = rowsToPrint.slice(p * rowsPerPage, (p + 1) * rowsPerPage);
        const blockH = slice.length * rowH;
        const startX = centerH ? Math.max(M, (PW - tableW) / 2) : M;
        const startY = centerV ? Math.min(PH - M - 18, (PH + blockH) / 2) : (PH - M - 18);

        page.drawText(toWinAnsi(sh.name || 'Spreadsheet').slice(0, 60), { x: startX, y: PH - 24, size: 12, font: fontBold, color: rgb(0.08, 0.12, 0.2) });
        slice.forEach((r, ri) => {
          const yTop = startY - ri * rowH;
          for (let c = 0; c < nCols; c++) {
            const x = startX + c * colW;
            if (gridlines) {
              page.drawRectangle({ x, y: yTop - rowH, width: colW, height: rowH, borderColor: rgb(0.8, 0.84, 0.9), borderWidth: 0.5 });
            }
            const val = cellVal(sh, comp, r, c);
            if (val !== '' && val != null) {
              const fnt = r === 0 ? fontBold : font;
              const txt = clipToWidth(val, fnt, 8.5, Math.max(12, colW - 6));
              page.drawText(txt, { x: x + 3, y: yTop - 13, size: 8.5, font: fnt, color: rgb(0.1, 0.14, 0.22) });
            }
          }
        });
        page.drawText('Page ' + (p + 1) + ' of ' + totalPages, { x: PW / 2 - 24, y: 16, size: 8.5, font, color: rgb(0.45, 0.5, 0.58) });
      }
      const bytes = await pdfDoc.save();
      byId('s11AnalyticsModal')?.classList.add('hidden');
      if (window.__studioBridge && typeof window.__studioBridge.addUploadedPdfFiles === 'function') {
        const f = new File([bytes], (sh.name || 'Sheet').replace(/[^\w\-]+/g, '_') + '_PrintReady.pdf', { type: 'application/pdf' });
        await window.__studioBridge.addUploadedPdfFiles([f], true);
        window.__sdsV6S3?.setWorkspaceMode('pdf');
      }
      const warn = (truncatedCols || truncatedRows) ? ' (capped at 20 cols × 250 rows)' : '';
      toast('Exported Print-Ready PDF (' + totalPages + ' page' + (totalPages === 1 ? '' : 's') + ')' + warn);
    } catch (err) { toast('Print PDF failed: ' + err.message); }
  }

  // ===== Wire Events =====
  bind('s11AnalyticsBtn', () => { openAnalyticsModal('cond'); try { renderPivotSelectorsAndKpis(); } catch (_) {} });
  bind('s11CloseBtn', () => byId('s11AnalyticsModal')?.classList.add('hidden'));
  document.querySelectorAll('.s11-tab-btn').forEach((b) => {
    b.addEventListener('click', () => switchTab(b.getAttribute('data-s11-tab')));
  });

  bind('s11CfAddRuleBtn', () => addCondRule('rule'));
  bind('s11CfAddScaleBtn', () => addCondRule('colorScale'));
  bind('s11CfAddBarBtn', () => addCondRule('dataBar'));
  bind('s11CfClearBtn', () => {
    const sh = s5()?.activeSheet?.();
    if (!sh) return;
    s5().pushUndoSnapshot('Clear Cond Rules');
    sh.condRules = [];
    cfCacheComp = null;
    s5().renderVirtualGrid();
    s5().scheduleSave();
    renderRulesList();
    toast('Cleared all conditional rules');
  });
  bind('s11ProgToggleBtn', () => toggleFormatFlag('progressBar', 'Progress-Bar Cells'));
  bind('s11AcctDoubleBtn', () => toggleFormatFlag('acctDouble', 'Accounting Double-Underline'));

  bind('s11ChartBuildBtn', generateSelectedChart);
  bind('s11ChartDlSvgBtn', () => {
    if (!lastSvg) { toast('Generate a chart first'); return; }
    const url = URL.createObjectURL(new Blob([lastSvg], { type: 'image/svg+xml' }));
    const a = document.createElement('a'); a.href = url; a.download = 'chart.svg'; window.__sdsClickAnchor(a);
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  });
  bind('s11DescStatsBtn', runDescriptiveStatsToSheet);
  bind('s11CorrMatBtn', runCorrelationMatrix);

  bind('s11PivRunBtn', runPivotTableLite);
  bind('s11CsortRunBtn', runCustomSort);
  bind('s11DashBuildBtn', buildMultiSheetDashboard);

  bind('s11ProtToggleBtn', toggleSheetProtection);
  bind('s11ProtLockFormulasBtn', lockAllFormulaCellsOnly);
  bind('s11ProtUnlockSelBtn', () => markSelectionLock(true));
  bind('s11ProtLockSelBtn', () => markSelectionLock(false));
  bind('s11PrintPdfBtn', exportPrintReadySheetPdf);

  window.__sdsExtraCommands = (window.__sdsExtraCommands || []).concat([
    { label: 'Sheet: Conditional Formatting, Scales & Data Bars', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); openAnalyticsModal('cond'); } },
    { label: 'Sheet: Advanced Charts (Combo, Histogram, Waterfall, R²)', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); openAnalyticsModal('charts'); } },
    { label: 'Sheet: Pivot-Table-Lite & Multi-Sheet Dashboard', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); openAnalyticsModal('pivot'); } },
    { label: 'Sheet: Correlation Matrix Heatmap & Descriptive Stats', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); openAnalyticsModal('charts'); } },
    { label: 'Sheet: Sheet Protection & Lock Formulas', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); openAnalyticsModal('protect'); } },
    { label: 'Sheet: Print-Ready PDF (Centered + Gridlines)', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); openAnalyticsModal('protect'); } },
  ]);

  window.__sdsV6S11 = {
    version: 'v6.0-S11-B11',
    core: C,
    isCellEditBlocked,
    isRangeEditBlocked,
    openAnalyticsModal,
  };
})();
;

/* --- [block 24] id="s15SheetWrangleScript" --- */
;
/* =========================================================================
 * SDS PDF Studio v6 — Sprint S15 (B15 Hardened): Excel Wrangling, SQL-Lite & Shortcuts Engine
 * Pure logic module (DOM-independent, zero eval/Function, 100% Node V8 testable)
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

  function colToLetters(c) {
    let n = c + 1;
    let out = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      out = String.fromCharCode(65 + rem) + out;
      n = Math.floor((n - 1) / 26);
    }
    return out;
  }

  function lettersToCol(str) {
    let n = 0;
    const u = String(str || '').toUpperCase();
    for (let i = 0; i < u.length; i++) {
      const code = u.charCodeAt(i);
      if (code < 65 || code > 90) return -1;
      n = n * 26 + (code - 64);
    }
    return n - 1;
  }

  // Normalize s5 string cell OR { raw, v } object cell (#1)
  function readCellRaw(cell) {
    if (cell == null) return '';
    if (typeof cell === 'string') return cell;
    if (typeof cell === 'number' || typeof cell === 'boolean') return String(cell);
    return cell.raw != null ? String(cell.raw) : '';
  }

  function readCellVal(cell, computedVal) {
    if (computedVal !== undefined) return computedVal;
    if (cell == null) return '';
    if (typeof cell === 'object' && cell.v !== undefined) return cell.v;
    return readCellRaw(cell);
  }

  function isErrVal(v) {
    return typeof v === 'string' && /^#(REF!|DIV\/0!|NAME\?|VALUE!|N\/A|NUM!|CYCLE!|CALC!|ERR!)$/i.test(v);
  }

  // ---------- 1. Formula Engine Extensions (7) ----------
  // 1a. Safe recursive-descent arithmetic/expression evaluator for LAMBDA-Lite (NO eval/Function)
  function evalSimpleExpr(expr, scope) {
    const src = String(expr || '').trim();
    if (!src) return 0;
    const tokens = [];
    let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9.]/.test(ch)) {
        let j = i;
        while (j < src.length && /[0-9.eE]/.test(src[j])) {
          if ((src[j] === 'e' || src[j] === 'E') && (src[j + 1] === '+' || src[j + 1] === '-')) j += 2;
          else j++;
        }
        tokens.push({ t: 'num', v: Number(src.slice(i, j)) });
        i = j;
        continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        let j = i;
        while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++;
        tokens.push({ t: 'id', v: src.slice(i, j) });
        i = j;
        continue;
      }
      if ('+-*/^(),'.includes(ch)) {
        tokens.push({ t: 'op', v: ch });
        i++;
        continue;
      }
      throw new Error(`Unexpected token: ${ch}`);
    }

    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseExpr() {
      let left = parseTerm();
      while (peek() && (peek().v === '+' || peek().v === '-')) {
        const op = consume().v;
        const right = parseTerm();
        if (isErrVal(left)) return left;
        if (isErrVal(right)) return right;
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parsePow();
      while (peek() && (peek().v === '*' || peek().v === '/')) {
        const op = consume().v;
        const right = parsePow();
        if (isErrVal(left)) return left;
        if (isErrVal(right)) return right;
        if (op === '/' && right === 0) return '#DIV/0!';
        left = op === '*' ? left * right : left / right;
      }
      return left;
    }

    function parsePow() {
      let base = parseUnary();
      if (peek() && peek().v === '^') {
        consume();
        const exp = parsePow();
        if (isErrVal(base)) return base;
        if (isErrVal(exp)) return exp;
        return Math.pow(base, exp);
      }
      return base;
    }

    function parseUnary() {
      if (peek() && peek().v === '-') {
        consume();
        const v = parseUnary();
        return isErrVal(v) ? v : -v;
      }
      if (peek() && peek().v === '+') {
        consume();
        const v = parseUnary();
        return isErrVal(v) ? v : +v;
      }
      return parsePrimary();
    }

    function parsePrimary() {
      const tk = peek();
      if (!tk) throw new Error('Unexpected end of expression');
      if (tk.t === 'num') { consume(); return tk.v; }
      if (tk.t === 'op' && tk.v === '(') {
        consume();
        const val = parseExpr();
        if (!peek() || peek().v !== ')') throw new Error('Missing )');
        consume();
        return val;
      }
      if (tk.t === 'id') {
        consume();
        const name = tk.v;
        if (peek() && peek().v === '(') {
          consume();
          const fArgs = [];
          if (peek() && peek().v !== ')') {
            fArgs.push(parseExpr());
            while (peek() && peek().v === ',') { consume(); fArgs.push(parseExpr()); }
          }
          if (!peek() || peek().v !== ')') throw new Error('Missing )');
          consume();
          for (const a of fArgs) if (isErrVal(a)) return a;
          const fn = name.toUpperCase();
          if (fn === 'ABS') return Math.abs(fArgs[0]);
          if (fn === 'SQRT') return fArgs[0] < 0 ? '#NUM!' : Math.sqrt(fArgs[0]);
          if (fn === 'ROUND') {
            const d = Math.trunc(Number(fArgs[1] || 0));
            const factor = Math.pow(10, d);
            return Math.round(fArgs[0] * factor) / factor;
          }
          if (fn === 'MIN') return Math.min(...fArgs);
          if (fn === 'MAX') return Math.max(...fArgs);
          if (fn === 'POW') return Math.pow(fArgs[0], fArgs[1]);
          throw new Error(`Unknown LAMBDA fn: ${fn}`);
        }
        if (Object.prototype.hasOwnProperty.call(scope, name)) return Number(scope[name]);
        if (Object.prototype.hasOwnProperty.call(scope, name.toLowerCase())) return Number(scope[name.toLowerCase()]);
        throw new Error(`Unknown param: ${name}`);
      }
      throw new Error(`Unexpected token: ${tk.v}`);
    }

    const res = parseExpr();
    if (pos < tokens.length) throw new Error('Trailing tokens');
    return res;
  }

  function evalLambdaLite(paramNames, bodyExpr, argValues) {
    if (!Array.isArray(paramNames) || !paramNames.length) return '#VALUE!';
    const scope = {};
    for (let i = 0; i < paramNames.length; i++) {
      const p = String(paramNames[i] || '').trim();
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(p)) return '#NAME?';
      scope[p] = Number(argValues[i] ?? 0);
    }
    try {
      const out = evalSimpleExpr(bodyExpr, scope);
      if (isErrVal(out)) return out;
      return !Number.isFinite(out) ? '#NUM!' : out;
    } catch {
      return '#VALUE!';
    }
  }

  // 1b. CONVERT(val, fromUnit, toUnit) — includes volume, area, speed (#22)
  const UNIT_GROUPS = {
    length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
    mass: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, lbm: 0.45359237, oz: 0.028349523125 },
    time: { s: 1, sec: 1, min: 60, mn: 60, hr: 3600, h: 3600, day: 86400, d: 86400 },
    pressure: { pa: 1, kpa: 1000, bar: 100000, atm: 101325, psi: 6894.757293168 },
    energy: { j: 1, kj: 1000, cal: 4.184, kcal: 4184, kwh: 3600000, wh: 3600 },
    data: { b: 1, kb: 1024, mb: 1048576, gb: 1073741824, tb: 1099511627776 },
    volume: { l: 1, ml: 0.001, m3: 1000, gal: 3.785411784, qt: 0.946352946, cup: 0.2365882365, floz: 0.0295735295625 },
    area: { m2: 1, km2: 1e6, cm2: 1e-4, ft2: 0.09290304, acre: 4046.8564224, ha: 10000 },
    speed: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, knot: 0.514444 },
  };

  function convertUnits(val, fromUnit, toUnit) {
    const n = Number(val);
    if (!Number.isFinite(n)) return '#VALUE!';
    const f = String(fromUnit || '').trim().toLowerCase();
    const t = String(toUnit || '').trim().toLowerCase();
    if (!f || !t) return '#N/A';
    if (f === t) return n;
    const tempSet = new Set(['c', 'cel', 'f', 'fah', 'k', 'kel']);
    if (tempSet.has(f) && tempSet.has(t)) {
      let cVal = n;
      if (f === 'f' || f === 'fah') cVal = (n - 32) * (5 / 9);
      else if (f === 'k' || f === 'kel') cVal = n - 273.15;
      if (t === 'c' || t === 'cel') return Number(cVal.toFixed(6));
      if (t === 'f' || t === 'fah') return Number((cVal * (9 / 5) + 32).toFixed(6));
      return Number((cVal + 273.15).toFixed(6));
    }
    for (const grp of Object.values(UNIT_GROUPS)) {
      if (Object.prototype.hasOwnProperty.call(grp, f) && Object.prototype.hasOwnProperty.call(grp, t)) {
        return Number(((n * grp[f]) / grp[t]).toPrecision(12));
      }
    }
    return '#N/A';
  }

  // 1c. ROMAN(num)
  function toRoman(num) {
    const n = Math.trunc(Number(num));
    if (!Number.isFinite(n) || n < 0 || n > 3999) return '#VALUE!';
    if (n === 0) return '';
    const map = [
      [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
      [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
      [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
    ];
    let rem = n;
    let out = '';
    for (const [v, sym] of map) {
      while (rem >= v) { out += sym; rem -= v; }
    }
    return out;
  }

  // 1d. Dynamic Array Helpers: FILTER, SORT, UNIQUE (unwraps s5 __range objects — #2)
  function to2D(val) {
    if (val && typeof val === 'object' && val.__range && Array.isArray(val.values)) {
      const rCount = Math.max(1, Number(val.rows) || 1);
      const cCount = Math.max(1, Number(val.cols) || Math.ceil(val.values.length / rCount));
      const mat = [];
      for (let r = 0; r < rCount; r++) {
        const row = [];
        for (let c = 0; c < cCount; c++) row.push(val.values[r * cCount + c] ?? '');
        mat.push(row);
      }
      return mat;
    }
    if (!Array.isArray(val)) return [[val]];
    if (!val.length) return [];
    return Array.isArray(val[0]) ? val : val.map((x) => [x]);
  }

  function filterArray(matrix, condArray, ifEmpty) {
    const rows = to2D(matrix);
    const conds = to2D(condArray).map((r) => r[0]);
    const out = [];
    for (let i = 0; i < rows.length; i++) {
      const c = conds[i];
      if (c === true || (typeof c === 'number' && c !== 0) || String(c).toUpperCase() === 'TRUE') {
        out.push(rows[i].slice());
      }
    }
    if (!out.length) return ifEmpty !== undefined ? ifEmpty : '#CALC!';
    return out;
  }

  function sortArray(matrix, sortCol1Based, ascending) {
    const rows = to2D(matrix).map((r) => r.slice());
    const col = Math.max(0, (Math.trunc(Number(sortCol1Based)) || 1) - 1);
    const dir = ascending === false || ascending === -1 ? -1 : 1;
    rows.sort((a, b) => {
      const va = a[col];
      const vb = b[col];
      const na = Number(va);
      const nb = Number(vb);
      if (va !== '' && vb !== '' && Number.isFinite(na) && Number.isFinite(nb)) {
        return (na - nb) * dir;
      }
      return String(va ?? '').localeCompare(String(vb ?? '')) * dir;
    });
    return rows;
  }

  function uniqueArray(matrix) {
    const rows = to2D(matrix);
    const seen = new Set();
    const out = [];
    for (const r of rows) {
      const key = JSON.stringify(r);
      if (!seen.has(key)) { seen.add(key); out.push(r.slice()); }
    }
    return out;
  }

  // 1e. SPARKLINE (unwraps s5 __range objects — #2)
  function unwrapFlatNums(values) {
    const raw = (values && typeof values === 'object' && values.__range && Array.isArray(values.values))
      ? values.values
      : (Array.isArray(values) ? values.flat(Infinity) : [values]);
    return raw.filter((v) => String(v ?? '').trim() !== '').map(Number).filter(Number.isFinite);
  }

  function sparklineText(values) {
    const nums = unwrapFlatNums(values);
    if (!nums.length) return '';
    const blocks = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const span = max - min || 1;
    return nums.map((n) => blocks[Math.min(7, Math.max(0, Math.round(((n - min) / span) * 7)))]).join('');
  }

  function buildSparklineSvg(values, type) {
    const nums = unwrapFlatNums(values);
    if (!nums.length) return '';
    const w = 120;
    const h = 28;
    const pad = 3;
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const span = max - min || 1;
    if (type === 'bar' || type === 'column') {
      const bw = Math.max(2, (w - pad * 2) / nums.length - 1);
      const bars = nums.map((n, i) => {
        const bh = Math.max(2, ((n - min) / span) * (h - pad * 2));
        const x = pad + i * ((w - pad * 2) / nums.length);
        const y = h - pad - bh;
        return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="#0072B2" rx="1"/>`;
      }).join('');
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bars}</svg>`;
    }
    const pts = nums.map((n, i) => {
      const x = pad + (nums.length === 1 ? (w - pad * 2) / 2 : (i / (nums.length - 1)) * (w - pad * 2));
      const y = h - pad - ((n - min) / span) * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polyline fill="none" stroke="#0072B2" stroke-width="1.8" points="${pts}"/></svg>`;
  }

  // 1f. AMOUNT_WORDS (fixes rounding overflow #10, quadrillion guard #10, singular/plural #23)
  const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function under1000Words(n) {
    let out = '';
    if (n >= 100) {
      out += ONES[Math.floor(n / 100)] + ' Hundred';
      n %= 100;
      if (n) out += ' ';
    }
    if (n >= 20) {
      out += TENS[Math.floor(n / 10)];
      if (n % 10) out += ' ' + ONES[n % 10];
    } else if (n > 0) {
      out += ONES[n];
    }
    return out;
  }

  function amountInWords(num, locale) {
    const n = Number(num);
    if (!Number.isFinite(n)) return '#VALUE!';
    const neg = n < 0;
    const abs = Math.abs(n);
    if (abs >= 1e15) return '#NUM!';
    const totalSub = Math.round(abs * 100);
    const whole = Math.floor(totalSub / 100);
    const frac = totalSub % 100;
    const isIndian = String(locale || 'IN').toUpperCase() !== 'INTL';

    function intToWordsIndian(v) {
      if (v === 0) return 'Zero';
      const parts = [];
      const crores = Math.floor(v / 10000000);
      if (crores) { parts.push(intToWordsIndian(crores) + ' Crore'); v %= 10000000; }
      const lakhs = Math.floor(v / 100000);
      if (lakhs) { parts.push(under1000Words(lakhs) + ' Lakh'); v %= 100000; }
      const thousands = Math.floor(v / 1000);
      if (thousands) { parts.push(under1000Words(thousands) + ' Thousand'); v %= 1000; }
      if (v) parts.push(under1000Words(v));
      return parts.join(' ');
    }

    function intToWordsIntl(v) {
      if (v === 0) return 'Zero';
      const scales = ['', 'Thousand', 'Million', 'Billion', 'Trillion'];
      const parts = [];
      let idx = 0;
      while (v > 0 && idx < scales.length) {
        const chunk = v % 1000;
        if (chunk) parts.unshift(under1000Words(chunk) + (scales[idx] ? ' ' + scales[idx] : ''));
        v = Math.floor(v / 1000);
        idx++;
      }
      return parts.join(' ');
    }

    const base = isIndian ? intToWordsIndian(whole) : intToWordsIntl(whole);
    const unitMain = isIndian ? (whole === 1 ? 'Rupee' : 'Rupees') : (whole === 1 ? 'Dollar' : 'Dollars');
    const unitSub = isIndian ? (frac === 1 ? 'Paisa' : 'Paise') : (frac === 1 ? 'Cent' : 'Cents');
    let res = `${neg ? 'Minus ' : ''}${base} ${unitMain}`;
    if (frac > 0) res += ` and ${under1000Words(frac)} ${unitSub}`;
    return res + ' Only';
  }

  // ---------- 2. Box-Whisker & Gantt Pure SVG Builders ----------
  function quantile(sorted, q) {
    if (!sorted.length) return 0;
    const pos = (sorted.length - 1) * q;
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    if (lo === hi) return sorted[lo];
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  }

  function buildBoxWhiskerSvg(seriesList) {
    const valid = (seriesList || []).map((s) => {
      const vals = (s.values || []).filter((v) => String(v ?? '').trim() !== '').map(Number).filter(Number.isFinite).sort((a, b) => a - b);
      if (!vals.length) return null;
      const q1 = quantile(vals, 0.25);
      const med = quantile(vals, 0.5);
      const q3 = quantile(vals, 0.75);
      const iqr = q3 - q1;
      const loFence = q1 - 1.5 * iqr;
      const hiFence = q3 + 1.5 * iqr;
      const inliers = vals.filter((v) => v >= loFence && v <= hiFence);
      const wLo = inliers.length ? inliers[0] : vals[0];
      const wHi = inliers.length ? inliers[inliers.length - 1] : vals[vals.length - 1];
      const outliers = vals.filter((v) => v < loFence || v > hiFence);
      return { name: String(s.name || 'Series'), q1, med, q3, wLo, wHi, outliers, min: vals[0], max: vals[vals.length - 1] };
    }).filter(Boolean);
    if (!valid.length) return '<svg xmlns="http://www.w3.org/2000/svg" width="460" height="80"><text x="12" y="40" font-size="12" fill="#64748b">No numeric data for Box-Whisker plot.</text></svg>';

    const gMin = Math.min(...valid.map((v) => v.min));
    const gMax = Math.max(...valid.map((v) => v.max));
    const span = gMax - gMin || 1;
    const W = 540;
    const rowH = 44;
    const H = 40 + valid.length * rowH + 24;
    const leftPad = 110;
    const rightPad = 24;
    const plotW = W - leftPad - rightPad;
    const sx = (v) => leftPad + ((v - gMin) / span) * plotW;

    const parts = valid.map((s, idx) => {
      const cy = 36 + idx * rowH + 14;
      const xLo = sx(s.wLo);
      const xHi = sx(s.wHi);
      const xQ1 = sx(s.q1);
      const xMed = sx(s.med);
      const xQ3 = sx(s.q3);
      const outDots = s.outliers.map((o) => `<circle cx="${sx(o).toFixed(1)}" cy="${cy}" r="3" fill="#D55E00"/>`).join('');
      return `
        <text x="${leftPad - 8}" y="${cy + 4}" text-anchor="end" font-size="11" fill="#0f172a">${escHtml(s.name.slice(0, 14))}</text>
        <line x1="${xLo.toFixed(1)}" y1="${cy}" x2="${xHi.toFixed(1)}" y2="${cy}" stroke="#334155" stroke-width="1.5"/>
        <line x1="${xLo.toFixed(1)}" y1="${cy - 6}" x2="${xLo.toFixed(1)}" y2="${cy + 6}" stroke="#334155" stroke-width="1.5"/>
        <line x1="${xHi.toFixed(1)}" y1="${cy - 6}" x2="${xHi.toFixed(1)}" y2="${cy + 6}" stroke="#334155" stroke-width="1.5"/>
        <rect x="${xQ1.toFixed(1)}" y="${cy - 10}" width="${Math.max(2, xQ3 - xQ1).toFixed(1)}" height="20" fill="#bae6fd" stroke="#0072B2" stroke-width="1.5" rx="2"/>
        <line x1="${xMed.toFixed(1)}" y1="${cy - 10}" x2="${xMed.toFixed(1)}" y2="${cy + 10}" stroke="#0f172a" stroke-width="2"/>
        ${outDots}`;
    }).join('');

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="background:#fff;border:1px solid #e2e8f0;border-radius:8px;">
      <text x="12" y="20" font-size="12" font-weight="700" fill="#0f172a">Box-Whisker Distribution (IQR &amp; Outliers)</text>
      ${parts}
      <line x1="${leftPad}" y1="${H - 22}" x2="${W - rightPad}" y2="${H - 22}" stroke="#cbd5e1"/>
      <text x="${leftPad}" y="${H - 8}" font-size="10" fill="#64748b">${gMin.toFixed(2)}</text>
      <text x="${W - rightPad}" y="${H - 8}" text-anchor="end" font-size="10" fill="#64748b">${gMax.toFixed(2)}</text>
    </svg>`;
  }

  function parseGanttTime(v) {
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    const num = Number(v);
    if (String(v).trim() !== '' && Number.isFinite(num)) return num;
    const ms = Date.parse(String(v || ''));
    return Number.isFinite(ms) ? ms / 86400000 : NaN;
  }

  function buildGanttSvg(tasks) {
    const parsed = (tasks || []).map((t) => {
      const s = parseGanttTime(t.start);
      const e = parseGanttTime(t.end);
      if (!Number.isFinite(s) || !Number.isFinite(e)) return null;
      return {
        name: String(t.name || 'Task'),
        start: Math.min(s, e),
        end: Math.max(s, e, Math.min(s, e) + 0.5),
        progress: Math.max(0, Math.min(100, Number(t.progress) || 0)),
      };
    }).filter(Boolean);
    if (!parsed.length) return '<svg xmlns="http://www.w3.org/2000/svg" width="460" height="80"><text x="12" y="40" font-size="12" fill="#64748b">Need columns: Task, Start, End [, Progress %].</text></svg>';

    const minT = Math.min(...parsed.map((p) => p.start));
    const maxT = Math.max(...parsed.map((p) => p.end));
    const span = maxT - minT || 1;
    const W = 560;
    const rowH = 30;
    const H = 40 + parsed.length * rowH + 22;
    const leftPad = 130;
    const rightPad = 24;
    const plotW = W - leftPad - rightPad;
    const sx = (v) => leftPad + ((v - minT) / span) * plotW;

    const bars = parsed.map((t, idx) => {
      const y = 36 + idx * rowH;
      const x1 = sx(t.start);
      const bw = Math.max(6, sx(t.end) - x1);
      const pw = bw * (t.progress / 100);
      return `
        <text x="${leftPad - 8}" y="${y + 15}" text-anchor="end" font-size="11" fill="#0f172a">${escHtml(t.name.slice(0, 18))}</text>
        <rect x="${x1.toFixed(1)}" y="${y + 3}" width="${bw.toFixed(1)}" height="18" fill="#cbd5e1" rx="4"/>
        ${pw > 0 ? `<rect x="${x1.toFixed(1)}" y="${y + 3}" width="${pw.toFixed(1)}" height="18" fill="#009E73" rx="4"/>` : ''}
        <text x="${(x1 + bw + 4).toFixed(1)}" y="${y + 15}" font-size="10" fill="#475569">${t.progress}%</text>`;
    }).join('');

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="background:#fff;border:1px solid #e2e8f0;border-radius:8px;">
      <text x="12" y="20" font-size="12" font-weight="700" fill="#0f172a">Gantt Timeline (${parsed.length} tasks)</text>
      ${bars}
    </svg>`;
  }

  // ---------- 3. Data Wrangling Studio (11 Pure Matrix Transforms) ----------
  function unpivotWideToLong(rows, idColCount) {
    if (!Array.isArray(rows) || rows.length < 2) return [];
    const header = rows[0];
    const idN = Math.max(1, Math.min(header.length - 1, Math.trunc(Number(idColCount)) || 1));
    const out = [header.slice(0, idN).concat(['Attribute', 'Value'])];
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r] || [];
      const idVals = Array.from({ length: idN }, (_, i) => row[i] ?? '');
      for (let c = idN; c < header.length; c++) {
        out.push(idVals.concat([header[c] ?? `Col${c + 1}`, row[c] ?? '']));
      }
    }
    return out;
  }

  function fillDownBlanks(rows, colIndices) {
    const out = (rows || []).map((r) => r.slice());
    const cols = Array.isArray(colIndices) && colIndices.length
      ? colIndices
      : Array.from({ length: out[0] ? out[0].length : 0 }, (_, i) => i);
    for (const c of cols) {
      let last = '';
      for (let r = 0; r < out.length; r++) {
        const val = out[r][c];
        if (val !== '' && val != null) last = val;
        else if (last !== '') out[r][c] = last;
      }
    }
    return out;
  }

  // Rectangular output (#20)
  function splitColumn(rows, colIdx, delimiter) {
    const delim = delimiter == null || delimiter === '' ? ',' : String(delimiter);
    const c = Math.max(0, Math.trunc(Number(colIdx)) || 0);
    const parts = (rows || []).map((r) => String(r[c] ?? '').split(delim).map((s) => s.trim()));
    const maxParts = Math.max(1, ...parts.map((p) => p.length));
    const rawOut = (rows || []).map((r, idx) => {
      const before = r.slice(0, c);
      const after = r.slice(c + 1);
      const mid = Array.from({ length: maxParts }, (_, k) => parts[idx][k] ?? '');
      return before.concat(mid, after);
    });
    const maxLen = Math.max(0, ...rawOut.map((r) => r.length));
    return rawOut.map((r) => (r.length < maxLen ? r.concat(Array(maxLen - r.length).fill('')) : r));
  }

  function mergeColumns(rows, colIndices, separator) {
    const sep = separator == null ? ' ' : String(separator);
    const cols = (colIndices || []).filter((i) => Number.isInteger(i) && i >= 0);
    if (cols.length < 2) return (rows || []).map((r) => r.slice());
    const dropSet = new Set(cols.slice(1));
    const target = cols[0];
    return (rows || []).map((r) => {
      const merged = cols.map((c) => String(r[c] ?? '').trim()).filter(Boolean).join(sep);
      const next = [];
      for (let i = 0; i < r.length; i++) {
        if (i === target) next.push(merged);
        else if (!dropSet.has(i)) next.push(r[i]);
      }
      return next;
    });
  }

  function shuffleRows(rows, hasHeader, randFn) {
    if (!Array.isArray(rows) || rows.length <= 1) return (rows || []).map((r) => r.slice());
    const rng = typeof randFn === 'function' ? randFn : Math.random;
    const head = hasHeader ? [rows[0].slice()] : [];
    const body = (hasHeader ? rows.slice(1) : rows.slice()).map((r) => r.slice());
    for (let i = body.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = body[i];
      body[i] = body[j];
      body[j] = tmp;
    }
    return head.concat(body);
  }

  // Allow 0% / 0 rows (#18)
  function sampleRows(rows, countOrPct, isPct, hasHeader, randFn) {
    if (!Array.isArray(rows) || !rows.length) return [];
    const head = hasHeader ? [rows[0].slice()] : [];
    const body = (hasHeader ? rows.slice(1) : rows.slice()).map((r) => r.slice());
    const numArg = Number(countOrPct);
    if (numArg === 0) return head;
    const target = isPct
      ? Math.max(0, Math.round(body.length * (Math.max(0, Math.min(100, numArg)) / 100)))
      : Math.max(0, Math.min(body.length, Math.trunc(numArg) || 1));
    const shuffled = shuffleRows(body, false, randFn);
    return head.concat(shuffled.slice(0, target));
  }

  function isNonBlankNum(v) {
    if (v === '' || v == null || typeof v === 'boolean') return false;
    if (typeof v === 'string' && v.trim() === '') return false;
    return Number.isFinite(Number(v));
  }

  // Blank-safe Z-Score, Min-Max, Running Total (#7)
  function zScoreColumn(rows, colIdx, hasHeader) {
    const start = hasHeader ? 1 : 0;
    const nums = [];
    for (let r = start; r < rows.length; r++) {
      if (isNonBlankNum(rows[r][colIdx])) nums.push(Number(rows[r][colIdx]));
    }
    const mean = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
    const variance = nums.length ? nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length : 0;
    const sd = Math.sqrt(variance);
    return rows.map((r, idx) => {
      const out = r.slice();
      if (hasHeader && idx === 0) { out.push('Z-Score'); return out; }
      if (!isNonBlankNum(r[colIdx])) { out.push(''); return out; }
      const n = Number(r[colIdx]);
      out.push(sd > 0 ? Number(((n - mean) / sd).toFixed(4)) : 0);
      return out;
    });
  }

  function minMaxColumn(rows, colIdx, hasHeader) {
    const start = hasHeader ? 1 : 0;
    const nums = [];
    for (let r = start; r < rows.length; r++) {
      if (isNonBlankNum(rows[r][colIdx])) nums.push(Number(rows[r][colIdx]));
    }
    const min = nums.length ? Math.min(...nums) : 0;
    const max = nums.length ? Math.max(...nums) : 0;
    const span = max - min;
    return rows.map((r, idx) => {
      const out = r.slice();
      if (hasHeader && idx === 0) { out.push('MinMax [0,1]'); return out; }
      if (!isNonBlankNum(r[colIdx])) { out.push(''); return out; }
      const n = Number(r[colIdx]);
      out.push(Number((span > 0 ? (n - min) / span : 0).toFixed(4)));
      return out;
    });
  }

  function runningTotalAndCumPct(rows, colIdx, hasHeader) {
    const start = hasHeader ? 1 : 0;
    let total = 0;
    for (let r = start; r < rows.length; r++) {
      if (isNonBlankNum(rows[r][colIdx])) total += Number(rows[r][colIdx]);
    }
    let acc = 0;
    return rows.map((r, idx) => {
      const out = r.slice();
      if (hasHeader && idx === 0) { out.push('Running Total', 'Cum %'); return out; }
      if (isNonBlankNum(r[colIdx])) {
        acc += Number(r[colIdx]);
        out.push(Number(acc.toFixed(4)), total !== 0 ? Number(((acc / total) * 100).toFixed(2)) : 0);
      } else {
        out.push('', '');
      }
      return out;
    });
  }

  function rankAndPercentile(rows, colIdx, hasHeader) {
    const start = hasHeader ? 1 : 0;
    const nums = [];
    for (let r = start; r < rows.length; r++) {
      if (isNonBlankNum(rows[r][colIdx])) nums.push(Number(rows[r][colIdx]));
    }
    const desc = nums.slice().sort((a, b) => b - a);
    const asc = nums.slice().sort((a, b) => a - b);
    return rows.map((r, idx) => {
      const out = r.slice();
      if (hasHeader && idx === 0) { out.push('Rank', 'Percentile %'); return out; }
      if (isNonBlankNum(r[colIdx])) {
        const n = Number(r[colIdx]);
        const rank = desc.indexOf(n) + 1;
        const pct = asc.length > 1 ? (asc.indexOf(n) / (asc.length - 1)) * 100 : 100;
        out.push(rank, Number(pct.toFixed(2)));
      } else {
        out.push('', '');
      }
      return out;
    });
  }

  function extractEmailsAndUrlsFromRows(rows, colIdx, hasHeader) {
    const emailRe = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
    const urlRe = /\bhttps?:\/\/[^\s<>()[\]"']+/gi;
    return rows.map((r, idx) => {
      const out = r.slice();
      if (hasHeader && idx === 0) { out.push('Extracted Emails', 'Extracted URLs'); return out; }
      const s = String(r[colIdx] ?? '');
      const emails = Array.from(new Set(s.match(emailRe) || [])).join('; ');
      const urls = Array.from(new Set((s.match(urlRe) || []).map((u) => u.replace(/[.,;:!?]+$/, '')))).join('; ');
      out.push(emails, urls);
      return out;
    });
  }

  // Negative-sign-safe padLeadingZeros (#19)
  function padLeadingZeros(rows, colIdx, width, hasHeader) {
    const w = Math.max(1, Math.min(32, Math.trunc(Number(width)) || 5));
    return rows.map((r, idx) => {
      const out = r.slice();
      if (hasHeader && idx === 0) return out;
      const s = String(r[colIdx] ?? '').trim();
      if (s !== '') {
        if (s.startsWith('-')) out[colIdx] = '-' + s.slice(1).padStart(Math.max(1, w - 1), '0');
        else out[colIdx] = s.padStart(w, '0');
      }
      return out;
    });
  }

  // Precision-preserving & safe locale conversion (#14)
  function convertLocaleNumber(val, mode) {
    const s = String(val ?? '').trim();
    if (!s) return '';
    if (mode === 'eu_to_canonical') {
      const compact = s.replace(/[€\s]/g, '');
      let cleaned = compact;
      if (compact.includes(',')) {
        cleaned = compact.replace(/\./g, '').replace(',', '.');
      } else if (/^-?\d{1,3}(\.\d{3})+$/.test(compact)) {
        cleaned = compact.replace(/\./g, '');
      }
      const n = Number(cleaned);
      return Number.isFinite(n) ? String(n) : s;
    }
    if (mode === 'in_to_canonical') {
      const cleaned = s.replace(/[₹,\s]/g, '');
      const n = Number(cleaned);
      return Number.isFinite(n) ? String(n) : s;
    }
    const rawClean = s.replace(/[₹€,\s]/g, '');
    const n = Number(rawClean);
    if (!Number.isFinite(n)) return s;
    const decMatch = /\.(\d+)$/.exec(rawClean);
    const decPart = decMatch ? decMatch[1] : null;
    const intP = String(Math.floor(Math.abs(n)));
    if (mode === 'canonical_to_eu') {
      const grp = intP.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      return (n < 0 ? '-' : '') + grp + (decPart != null ? ',' + decPart : '');
    }
    if (mode === 'canonical_to_in') {
      let grp = intP;
      if (intP.length > 3) {
        const last3 = intP.slice(-3);
        const rest = intP.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
        grp = rest + ',' + last3;
      }
      return (n < 0 ? '-' : '') + grp + (decPart != null ? '.' + decPart : '');
    }
    return s;
  }

  // ---------- 4. F4 Anchor Cycle, Dependency Tree, Sheet Diff & Broken Formula Audit ----------
  function cycleSingleRef(ref) {
    const m = /^(\$?)([A-Z]+)(\$?)(\d+)$/i.exec(ref);
    if (!m) return ref;
    const [, dc, col, dr, row] = m;
    const uCol = col.toUpperCase();
    if (!dc && !dr) return `$${uCol}$${row}`;
    if (dc && dr) return `${uCol}$${row}`;
    if (!dc && dr) return `$${uCol}${row}`;
    return `${uCol}${row}`;
  }

  // Avoid corrupting LOG10(5) or Sheet1!A1 (#11)
  function cycleFormulaAnchorAtCursor(formula, cursorPos) {
    const src = String(formula || '');
    const pos = Math.max(0, Math.min(src.length, Number(cursorPos) || 0));
    const re = /(?<![A-Za-z0-9_])\$?[A-Z]+\$?\d+(?![A-Za-z0-9_(!])/gi;
    let m;
    while ((m = re.exec(src)) !== null) {
      const start = m.index;
      const end = start + m[0].length;
      if (pos >= start && pos <= end) {
        const nextRef = cycleSingleRef(m[0]);
        return {
          text: src.slice(0, start) + nextRef + src.slice(end),
          start,
          end: start + nextRef.length,
        };
      }
    }
    return { text: src, start: pos, end: pos };
  }

  // Strip quoted strings, exclude sheet-qualified refs & range endpoint re-matching (#4)
  function extractRefsFromFormula(formula) {
    const raw = String(formula || '');
    if (!raw.startsWith('=')) return [];
    const noStrings = raw.replace(/"(?:""|[^"])*"/g, '""');
    // Remove cross-sheet qualified refs like Sheet2!A1:B2 or 'My Sheet'!A1 so they don't collide with current sheet
    const sameSheetOnly = noStrings.replace(/(?:'[^']+'|[A-Za-z0-9_]+)!\$?[A-Z]+\$?\d+(?::\$?[A-Z]+\$?\d+)?/gi, '');
    const refs = new Set();

    // Ranges first, then erase them so single-ref pass doesn't double-match endpoints
    const rangeRe = /(?<![A-Za-z0-9_!])\$?([A-Z]+)\$?(\d+):\$?([A-Z]+)\$?(\d+)(?![A-Za-z0-9_(])/gi;
    const afterRanges = sameSheetOnly.replace(rangeRe, (_, c1s, r1s, c2s, r2s) => {
      const c1 = lettersToCol(c1s);
      const r1 = parseInt(r1s, 10) - 1;
      const c2 = lettersToCol(c2s);
      const r2 = parseInt(r2s, 10) - 1;
      const rLo = Math.min(r1, r2), rHi = Math.min(Math.max(r1, r2), rLo + 200);
      const cLo = Math.min(c1, c2), cHi = Math.min(Math.max(c1, c2), cLo + 50);
      for (let r = rLo; r <= rHi; r++) {
        for (let c = cLo; c <= cHi; c++) refs.add(`${r},${c}`);
      }
      return '';
    });

    const singleRe = /(?<![A-Za-z0-9_!])\$?([A-Z]+)\$?(\d+)(?![A-Za-z0-9_(!])/gi;
    let sm;
    while ((sm = singleRe.exec(afterRanges)) !== null) {
      const c = lettersToCol(sm[1]);
      const r = parseInt(sm[2], 10) - 1;
      if (r >= 0 && c >= 0) refs.add(`${r},${c}`);
    }
    return Array.from(refs);
  }

  // Handles s5 string cells AND { raw, v } objects (#1)
  function buildDependencyTree(sheet, rootRow, rootCol, maxDepth) {
    const cells = (sheet && sheet.cells) || {};
    const limit = Math.max(1, Math.min(6, Number(maxDepth) || 3));
    const rootKey = `${rootRow},${rootCol}`;
    const cycles = [];

    function walkPrec(key, depth, path) {
      if (depth > limit) return [];
      const raw = readCellRaw(cells[key]);
      const refs = extractRefsFromFormula(raw);
      return refs.map((rk) => {
        const [rr, cc] = rk.split(',').map(Number);
        const label = colToLetters(cc) + (rr + 1);
        if (path.has(rk)) {
          cycles.push(`${label} (cycle)`);
          return { key: rk, label, circular: true, children: [] };
        }
        const nextPath = new Set(path);
        nextPath.add(rk);
        return { key: rk, label, circular: false, children: walkPrec(rk, depth + 1, nextPath) };
      });
    }

    const dependents = [];
    for (const [k, cell] of Object.entries(cells)) {
      const raw = readCellRaw(cell);
      if (!raw.startsWith('=')) continue;
      const refs = extractRefsFromFormula(raw);
      if (refs.includes(rootKey)) {
        const [rr, cc] = k.split(',').map(Number);
        dependents.push({ key: k, label: colToLetters(cc) + (rr + 1), formula: raw });
      }
    }

    return {
      root: { key: rootKey, label: colToLetters(rootCol) + (rootRow + 1) },
      precedents: walkPrec(rootKey, 1, new Set([rootKey])),
      dependents,
      cycles,
    };
  }

  function diffSheets(sheetA, sheetB) {
    const ca = (sheetA && sheetA.cells) || {};
    const cb = (sheetB && sheetB.cells) || {};
    const allKeys = Array.from(new Set([...Object.keys(ca), ...Object.keys(cb)]));
    const diffs = [];
    for (const k of allKeys) {
      const aRaw = readCellRaw(ca[k]);
      const bRaw = readCellRaw(cb[k]);
      if (aRaw === bRaw) continue;
      const [r, c] = k.split(',').map(Number);
      const label = colToLetters(c) + (r + 1);
      if (!aRaw && bRaw) diffs.push({ key: k, label, type: 'added', before: '', after: bRaw });
      else if (aRaw && !bRaw) diffs.push({ key: k, label, type: 'removed', before: aRaw, after: '' });
      else diffs.push({ key: k, label, type: 'changed', before: aRaw, after: bRaw });
    }
    return diffs;
  }

  // Handles s5 string cells + computedMap + ignores parens in quotes + catches `)(` (#1, #13)
  function auditBrokenFormulas(sheet, computedMap) {
    const cells = (sheet && sheet.cells) || {};
    const comp = computedMap || {};
    const issues = [];
    for (const [k, cell] of Object.entries(cells)) {
      if (cell == null) continue;
      const raw = readCellRaw(cell);
      const val = String(readCellVal(cell, comp[k]) ?? '');
      const [r, c] = k.split(',').map(Number);
      const label = colToLetters(c) + (r + 1);
      if (isErrVal(val)) {
        issues.push({ key: k, row: r, col: c, label, formula: raw, error: val });
        continue;
      }
      if (raw.startsWith('=')) {
        let depth = 0;
        let inQ = false;
        let badOrder = false;
        for (let i = 0; i < raw.length; i++) {
          const ch = raw[i];
          if (ch === '"') { inQ = !inQ; continue; }
          if (inQ) continue;
          if (ch === '(') depth++;
          else if (ch === ')') {
            depth--;
            if (depth < 0) { badOrder = true; break; }
          }
        }
        if (badOrder || depth !== 0) {
          issues.push({ key: k, row: r, col: c, label, formula: raw, error: 'Unbalanced parentheses' });
        }
      }
    }
    return issues;
  }

  // ---------- 5. Offline Quick SQL-Lite Engine (SELECT/WHERE/GROUP BY/ORDER BY/LIMIT) ----------
  function splitCsvRespectQuotes(str) {
    const parts = [];
    let cur = '';
    let inQ = false;
    let qCh = '';
    let depth = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (inQ) {
        cur += ch;
        if (ch === qCh) inQ = false;
      } else if (ch === '\'' || ch === '"') {
        inQ = true; qCh = ch; cur += ch;
      } else if (ch === '(') { depth++; cur += ch; }
      else if (ch === ')') { depth = Math.max(0, depth - 1); cur += ch; }
      else if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    if (cur.trim()) parts.push(cur.trim());
    return parts;
  }

  // Quote-aware logical keyword splitter (#5)
  function splitKeywordRespectQuotes(str, keyword) {
    const parts = [];
    let cur = '';
    let inQ = false;
    let qCh = '';
    const kwRe = new RegExp(`^\\s+${keyword}\\s+`, 'i');
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (inQ) {
        cur += ch;
        if (ch === qCh) inQ = false;
        continue;
      }
      if (ch === '\'' || ch === '"') {
        inQ = true; qCh = ch; cur += ch;
        continue;
      }
      const rem = str.slice(i);
      const km = kwRe.exec(rem);
      if (km) {
        parts.push(cur.trim());
        cur = '';
        i += km[0].length - 1;
        continue;
      }
      cur += ch;
    }
    if (cur.trim()) parts.push(cur.trim());
    return parts;
  }

  function parseWhereConditions(whereStr) {
    if (!whereStr) return [];
    const orBranches = splitKeywordRespectQuotes(whereStr, 'OR');
    return orBranches.map((branch) => {
      const andConds = splitKeywordRespectQuotes(branch, 'AND');
      return andConds.map((cond) => {
        const m = /^(?:"([^"]+)"|([A-Za-z0-9_ ]+?))\s*(=|!=|<>|>=|<=|>|<|LIKE|CONTAINS)\s*(.+)$/i.exec(cond.trim());
        if (!m) throw new Error(`Invalid WHERE condition: "${cond.trim()}"`);
        const colKey = (m[1] || m[2]).trim().toLowerCase();
        const op = m[3].toUpperCase();
        let rhsRaw = m[4].trim();
        const isStrLit = (rhsRaw.startsWith('\'') && rhsRaw.endsWith('\'')) || (rhsRaw.startsWith('"') && rhsRaw.endsWith('"'));
        if (isStrLit) rhsRaw = rhsRaw.slice(1, -1);
        return { colKey, op, rhsRaw, isStrLit };
      });
    });
  }

  function evalParsedWhere(rowObj, parsedBranches) {
    if (!parsedBranches || !parsedBranches.length) return true;
    return parsedBranches.some((andConds) => andConds.every(({ colKey, op, rhsRaw, isStrLit }) => {
      const lhs = rowObj[colKey];
      const lNum = Number(lhs);
      const rNum = Number(rhsRaw);
      const bothNum = !isStrLit && String(lhs ?? '').trim() !== '' && Number.isFinite(lNum) && Number.isFinite(rNum);

      if (op === '=') return bothNum ? lNum === rNum : String(lhs ?? '').toLowerCase() === rhsRaw.toLowerCase();
      if (op === '!=' || op === '<>') return bothNum ? lNum !== rNum : String(lhs ?? '').toLowerCase() !== rhsRaw.toLowerCase();
      if (op === '>') return bothNum ? lNum > rNum : String(lhs ?? '') > rhsRaw;
      if (op === '>=') return bothNum ? lNum >= rNum : String(lhs ?? '') >= rhsRaw;
      if (op === '<') return bothNum ? lNum < rNum : String(lhs ?? '') < rhsRaw;
      if (op === '<=') return bothNum ? lNum <= rNum : String(lhs ?? '') <= rhsRaw;
      if (op === 'CONTAINS') return String(lhs ?? '').toLowerCase().includes(rhsRaw.toLowerCase());
      if (op === 'LIKE') {
        const esc = rhsRaw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.');
        return new RegExp('^' + esc + '$', 'i').test(String(lhs ?? ''));
      }
      return true;
    }));
  }

  function runSqlLite(query, tablesMap) {
    const q = String(query || '').trim().replace(/;+\s*$/, '');
    const m = /^SELECT\s+(DISTINCT\s+)?(.+?)\s+FROM\s+([A-Za-z0-9_ -]+?)(?:\s+WHERE\s+(.+?))?(?:\s+GROUP\s+BY\s+([A-Za-z0-9_ ,]+?))?(?:\s+ORDER\s+BY\s+(.+?))?(?:\s+LIMIT\s+(\d+))?$/i.exec(q);
    if (!m) throw new Error('Syntax: SELECT cols FROM SheetName [WHERE ...] [GROUP BY ...] [ORDER BY ...] [LIMIT n]');
    const isDistinct = Boolean(m[1]);
    const selectRaw = m[2].trim();
    const tableName = m[3].trim();
    const whereRaw = m[4] ? m[4].trim() : '';
    const groupByRaw = m[5] ? m[5].trim() : '';
    const orderByRaw = m[6] ? m[6].trim() : '';
    const limitN = m[7] ? parseInt(m[7], 10) : null;

    let rows = null;
    for (const [k, v] of Object.entries(tablesMap || {})) {
      if (k.toLowerCase() === tableName.toLowerCase()) { rows = v; break; }
    }
    if (!rows || !rows.length) throw new Error(`Sheet/table "${tableName}" not found or empty.`);

    const headers = rows[0].map((h, i) => String(h || `Col${i + 1}`).trim());
    const dataObjs = rows.slice(1).map((r) => {
      const o = {};
      headers.forEach((h, i) => { o[h.toLowerCase()] = r[i] ?? ''; });
      return o;
    });

    const parsedWhere = parseWhereConditions(whereRaw);
    const filtered = dataObjs.filter((o) => evalParsedWhere(o, parsedWhere));

    const selectItems = selectRaw === '*'
      ? headers.map((h) => ({ raw: h, alias: h, agg: null, col: h.toLowerCase() }))
      : splitCsvRespectQuotes(selectRaw).map((expr) => {
        const asM = /^(.+?)\s+AS\s+([A-Za-z0-9_ ]+)$/i.exec(expr);
        const core = (asM ? asM[1] : expr).trim().replace(/^"|"$/g, '');
        const alias = (asM ? asM[2] : core).trim().replace(/^"|"$/g, '');
        const aggM = /^(COUNT|SUM|AVG|MIN|MAX)\(\s*(\*|[A-Za-z0-9_ "]+)\s*\)$/i.exec(core);
        if (aggM) return { raw: core, alias, agg: aggM[1].toUpperCase(), col: aggM[2].trim().replace(/^"|"$/g, '').toLowerCase() };
        return { raw: core, alias, agg: null, col: core.toLowerCase() };
      });

    const hasAgg = selectItems.some((it) => it.agg);
    // Keep companion row-object for ORDER BY on non-selected columns (#15)
    let pairedRows = [];

    if (groupByRaw || hasAgg) {
      const grpCols = groupByRaw ? groupByRaw.split(',').map((s) => s.trim().toLowerCase()) : [];
      const groups = new Map();
      filtered.forEach((o) => {
        const gk = grpCols.length ? grpCols.map((c) => String(o[c] ?? '')).join('\u0001') : '__ALL__';
        if (!groups.has(gk)) groups.set(gk, []);
        groups.get(gk).push(o);
      });
      groups.forEach((grpRows) => {
        const row = selectItems.map((it) => {
          if (!it.agg) return grpRows[0][it.col] ?? '';
          if (it.agg === 'COUNT') {
            return it.col === '*' ? grpRows.length : grpRows.filter((r) => String(r[it.col] ?? '').trim() !== '').length;
          }
          // Skip blank strings before Number() (#6)
          const nums = grpRows.map((r) => r[it.col]).filter(isNonBlankNum).map(Number);
          if (!nums.length) return 0;
          if (it.agg === 'SUM') return Number(nums.reduce((a, b) => a + b, 0).toFixed(6));
          if (it.agg === 'AVG') return Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(6));
          if (it.agg === 'MIN') return Math.min(...nums);
          if (it.agg === 'MAX') return Math.max(...nums);
          return '';
        });
        pairedRows.push({ row, src: grpRows[0] });
      });
    } else {
      pairedRows = filtered.map((o) => ({ row: selectItems.map((it) => o[it.col] ?? ''), src: o }));
    }

    const outHeaders = selectItems.map((it) => it.alias);
    if (orderByRaw) {
      const om = /^([A-Za-z0-9_() *"]+?)(?:\s+(ASC|DESC))?$/i.exec(orderByRaw);
      if (om) {
        const key = om[1].trim().replace(/^"|"$/g, '').toLowerCase();
        const dir = (om[2] || 'ASC').toUpperCase() === 'DESC' ? -1 : 1;
        const cIdx = outHeaders.findIndex((h) => h.toLowerCase() === key);
        const getSortVal = (p) => (cIdx >= 0 ? p.row[cIdx] : p.src[key]);
        pairedRows.sort((a, b) => {
          const va = getSortVal(a), vb = getSortVal(b);
          if (isNonBlankNum(va) && isNonBlankNum(vb)) return (Number(va) - Number(vb)) * dir;
          return String(va ?? '').localeCompare(String(vb ?? '')) * dir;
        });
      }
    }

    let outRows = pairedRows.map((p) => p.row);
    if (isDistinct) {
      const seen = new Set();
      outRows = outRows.filter((r) => {
        const k = JSON.stringify(r);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    }

    if (limitN != null && Number.isFinite(limitN)) {
      outRows = outRows.slice(0, limitN);
    }

    return { headers: outHeaders, rows: outRows };
  }

  const api = {
    escHtml,
    colToLetters,
    lettersToCol,
    readCellRaw,
    readCellVal,
    evalLambdaLite,
    convertUnits,
    toRoman,
    to2D,
    filterArray,
    sortArray,
    uniqueArray,
    sparklineText,
    buildSparklineSvg,
    amountInWords,
    buildBoxWhiskerSvg,
    buildGanttSvg,
    unpivotWideToLong,
    fillDownBlanks,
    splitColumn,
    mergeColumns,
    shuffleRows,
    sampleRows,
    zScoreColumn,
    minMaxColumn,
    runningTotalAndCumPct,
    rankAndPercentile,
    extractEmailsAndUrlsFromRows,
    padLeadingZeros,
    convertLocaleNumber,
    cycleFormulaAnchorAtCursor,
    extractRefsFromFormula,
    buildDependencyTree,
    diffSheets,
    auditBrokenFormulas,
    runSqlLite,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.__sdsV6S15Engine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
 * SDS PDF Studio v6 — Sprint S15 (B15 Hardened): Excel Wrangling, SQL-Lite & Shortcuts UI
 * Zero Layer-1 top-bar bloat: mounts inside .s5-ribbon + Ctrl+K + Grid Keys
 * ========================================================================= */
(function () {
  'use strict';

  const E = window.__sdsV6S15Engine;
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

  function s5() { return window.__sdsV6S5; }

  // ---------- 1. Register S15 Formula Extensions into __sdsV6S10Funcs ----------
  function registerS15Formulas() {
    window.__sdsV6S10Funcs = window.__sdsV6S10Funcs || {};
    const F = window.__sdsV6S10Funcs;

    F.CONVERT = (args, ev) => {
      if (args.length < 3) return '#VALUE!';
      return E.convertUnits(ev(args[0]), ev(args[1]), ev(args[2]));
    };
    F.ROMAN = (args, ev) => {
      if (!args.length) return '#VALUE!';
      return E.toRoman(ev(args[0]));
    };
    F.AMOUNT_WORDS = (args, ev) => {
      if (!args.length) return '#VALUE!';
      return E.amountInWords(ev(args[0]), args[1] ? ev(args[1]) : 'IN');
    };
    F.SPARKLINE = (args, ev) => {
      if (!args.length) return '#VALUE!';
      return E.sparklineText(ev(args[0]));
    };
    // Fixed arg detection (#9): scans backward skipping numeric literals (incl. negative strings)
    F.LAMBDA = (args, ev) => {
      if (args.length < 3) return '#VALUE!';
      const vals = args.map((a) => ev(a));
      const isNumLit = (v) => typeof v === 'number' || (typeof v === 'string' && /^-?\d+(?:\.\d+)?$/.test(v.trim()));
      let exprIdx = -1;
      for (let i = vals.length - 1; i >= 1; i--) {
        if (typeof vals[i] === 'string' && !isNumLit(vals[i])) { exprIdx = i; break; }
      }
      if (exprIdx < 1 || exprIdx >= vals.length - 1) return '#VALUE!';
      const params = vals.slice(0, exprIdx).map(String);
      const body = vals[exprIdx];
      const callArgs = vals.slice(exprIdx + 1);
      return E.evalLambdaLite(params, body, callArgs);
    };
    F.FILTER = (args, ev) => {
      if (args.length < 2) return '#VALUE!';
      const res = E.filterArray(ev(args[0]), ev(args[1]), args[2] ? ev(args[2]) : '#CALC!');
      return Array.isArray(res) ? res.map((r) => r.join(', ')).join(' | ') : res;
    };
    F.SORT = (args, ev) => {
      if (!args.length) return '#VALUE!';
      const col = args[1] ? ev(args[1]) : 1;
      const asc = args[2] ? ev(args[2]) !== -1 && ev(args[2]) !== false : true;
      const res = E.sortArray(ev(args[0]), col, asc);
      return Array.isArray(res) ? res.map((r) => r.join(', ')).join(' | ') : res;
    };
    F.UNIQUE = (args, ev) => {
      if (!args.length) return '#VALUE!';
      const res = E.uniqueArray(ev(args[0]));
      return Array.isArray(res) ? res.map((r) => r.join(', ')).join(' | ') : res;
    };
  }
  registerS15Formulas();

  // ---------- 2. Sheet Matrix Extraction & Writeback Helpers (s5 string-cell compatible — #1, #12) ----------
  function getSheetMatrix(sh, useSelection) {
    const api = s5();
    if (!sh || !api) return { r0: 0, c0: 0, rows: [], oldRows: 0, oldCols: 0 };
    const st = api.getState();
    const comp = (st && st.computed && st.computed[sh.id]) || {};
    let r1 = 0, c1 = 0, r2 = -1, c2 = -1;
    if (useSelection && st && st.sel && (st.sel.r1 !== st.sel.r2 || st.sel.c1 !== st.sel.c2)) {
      r1 = Math.min(st.sel.r1, st.sel.r2);
      r2 = Math.max(st.sel.r1, st.sel.r2);
      c1 = Math.min(st.sel.c1, st.sel.c2);
      c2 = Math.max(st.sel.c1, st.sel.c2);
    } else {
      Object.keys(sh.cells || {}).forEach((k) => {
        const [r, c] = k.split(',').map(Number);
        if (r > r2) r2 = r;
        if (c > c2) c2 = c;
      });
    }
    if (r2 < r1 || c2 < c1) return { r0: 0, c0: 0, rows: [], oldRows: 0, oldCols: 0 };
    const rows = [];
    for (let r = r1; r <= r2; r++) {
      const row = [];
      for (let c = c1; c <= c2; c++) {
        const k = api.cellKey(r, c);
        const val = E.readCellVal(sh.cells[k], comp[k]);
        row.push(val == null ? '' : val);
      }
      rows.push(row);
    }
    return { r0: r1, c0: c1, rows, oldRows: r2 - r1 + 1, oldCols: c2 - c1 + 1 };
  }

  // Stores plain strings in sh.cells[k] matching s5 data model (#1)
  function writeMatrixToNewSheet(name, rows) {
    const api = s5();
    if (!api) return;
    const wb = api.activeWb();
    if (!wb) return;
    api.pushUndoSnapshot();
    const sh = api.makeSheet(name);
    rows.forEach((row, r) => {
      row.forEach((val, c) => {
        if (val !== '' && val != null) {
          sh.cells[api.cellKey(r, c)] = String(val);
        }
      });
    });
    wb.sheets.push(sh);
    wb.activeSheetId = sh.id;
    api.renderWorkbookControls();
    api.recalcAndRender();
    api.scheduleSave();
  }

  // Clears leftover cells when matrix shrinks (#12)
  function writeMatrixInPlace(sh, r0, c0, rows, oldRows, oldCols) {
    const api = s5();
    if (!api || !sh) return;
    api.pushUndoSnapshot();
    const newR = rows.length;
    const newC = Math.max(0, ...rows.map((r) => r.length));
    const maxR = Math.max(newR, oldRows || 0);
    const maxC = Math.max(newC, oldCols || 0);
    for (let ri = 0; ri < maxR; ri++) {
      for (let ci = 0; ci < maxC; ci++) {
        const val = (ri < newR && ci < (rows[ri] ? rows[ri].length : 0)) ? rows[ri][ci] : '';
        api.setCellValue(r0 + ri, c0 + ci, val == null ? '' : String(val), true);
      }
    }
    api.recalcAndRender();
    api.scheduleSave();
  }

  // ---------- 3. Modal Host ----------
  function ensureS15Modal() {
    let host = byId('s15ModalHost');
    if (!host) {
      host = document.createElement('div');
      host.id = 's15ModalHost';
      host.className = 's7-modal-backdrop hidden';
      host.setAttribute('role', 'dialog');
      host.setAttribute('aria-modal', 'true');
      host.addEventListener('click', (ev) => { if (ev.target === host) closeS15Modal(); });
      document.body.appendChild(host);
    }
    return host;
  }

  function openS15Modal(title, bodyHtml, onMount) {
    const host = ensureS15Modal();
    host.innerHTML = `
      <div class="s7-modal-card" style="max-width:760px;width:95vw;max-height:88vh;display:flex;flex-direction:column;">
        <div class="s7-modal-hdr">
          <span style="font-weight:700;">${E.escHtml(title)}</span>
          <button id="s15ModalCloseBtn" type="button" class="s7-btn">✕</button>
        </div>
        <div id="s15ModalBody" class="s7-modal-body" style="overflow-y:auto;max-height:76vh;">${bodyHtml}</div>
      </div>`;
    host.classList.remove('hidden');
    byId('s15ModalCloseBtn')?.addEventListener('click', closeS15Modal);
    if (typeof onMount === 'function') onMount(byId('s15ModalBody'));
  }

  function closeS15Modal() {
    const host = byId('s15ModalHost');
    if (host) { host.classList.add('hidden'); host.innerHTML = ''; }
  }

  // ---------- 4. Wrangling Studio + Box-Whisker / Gantt Modal ----------
  function openWrangleModal() {
    const api = s5();
    const sh = api?.activeSheet();
    if (!sh) { toast('Open Sheet Studio first.'); return; }
    const { r0, c0, rows, oldRows, oldCols } = getSheetMatrix(sh, true);
    if (!rows.length) { toast('Add data to the active sheet first.'); return; }

    openS15Modal('Sheet Wrangling Studio & Charts (S15)', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#f8fafc;border:1px solid #e2e8f0;padding:8px;border-radius:8px;">
          <label>Target Col (0-based): <input id="s15ColIdx" type="number" value="0" min="0" style="width:54px;border:1px solid #cbd5e1;border-radius:4px;padding:2px 4px;"></label>
          <label>Param / Delim / Width: <input id="s15ParamIn" type="text" value="," style="width:90px;border:1px solid #cbd5e1;border-radius:4px;padding:2px 4px;"></label>
          <label><input id="s15HasHdr" type="checkbox" checked> Has Header Row</label>
          <label><input id="s15NewSheetChk" type="checkbox" checked> Output to New Sheet</label>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
          <button type="button" class="s7-btn s15-wr" data-op="unpivot">Unpivot Wide → Long</button>
          <button type="button" class="s7-btn s15-wr" data-op="filldown">Fill Down Blanks</button>
          <button type="button" class="s7-btn s15-wr" data-op="splitcol">Split Column</button>
          <button type="button" class="s7-btn s15-wr" data-op="mergecols">Merge Cols (0,1)</button>
          <button type="button" class="s7-btn s15-wr" data-op="shuffle">Shuffle Rows</button>
          <button type="button" class="s7-btn s15-wr" data-op="sample">Random Sample (N)</button>
          <button type="button" class="s7-btn s15-wr" data-op="zscore">Z-Score Standardize</button>
          <button type="button" class="s7-btn s15-wr" data-op="minmax">Min-Max [0,1]</button>
          <button type="button" class="s7-btn s15-wr" data-op="running">Running Total &amp; Cum%</button>
          <button type="button" class="s7-btn s15-wr" data-op="rank">Rank &amp; Percentile</button>
          <button type="button" class="s7-btn s15-wr" data-op="extract">Extract Emails / URLs</button>
          <button type="button" class="s7-btn s15-wr" data-op="padzero">Pad Leading Zeros</button>
          <button type="button" class="s7-btn s15-wr" data-op="eu2in">EU → Canonical Num</button>
          <button type="button" class="s7-btn s15-wr" data-op="in2can">IN → Canonical Num</button>
          <button type="button" class="s7-btn s15-wr" data-op="can2in">Canonical → IN Format</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid #e2e8f0;padding-top:8px;">
          <button id="s15BoxPlotBtn" type="button" class="s7-btn" style="background:#0072B2;color:#fff;">Box-Whisker SVG</button>
          <button id="s15GanttBtn" type="button" class="s7-btn" style="background:#009E73;color:#fff;">Gantt Chart SVG</button>
          <button id="s15HideFormBtn" type="button" class="s7-btn">Toggle Hidden Formula Bar</button>
          <button id="s15VimBtn" type="button" class="s7-btn">Toggle Vim Nav (hjkl)</button>
          <button id="s15SplitBtn" type="button" class="s7-btn">Toggle Split Pane</button>
        </div>
        <div id="s15ChartPreview"></div>
      </div>
    `, (body) => {
      body.querySelectorAll('.s15-wr').forEach((btn) => {
        btn.addEventListener('click', () => {
          const op = btn.dataset.op;
          const colIdx = Math.max(0, parseInt(byId('s15ColIdx').value, 10) || 0);
          const param = byId('s15ParamIn').value;
          const hasHdr = !!byId('s15HasHdr').checked;
          const toNew = !!byId('s15NewSheetChk').checked;
          let res = rows;
          if (op === 'unpivot') res = E.unpivotWideToLong(rows, parseInt(param, 10) || 1);
          else if (op === 'filldown') res = E.fillDownBlanks(rows, [colIdx]);
          else if (op === 'splitcol') res = E.splitColumn(rows, colIdx, param || ',');
          else if (op === 'mergecols') res = E.mergeColumns(rows, [colIdx, colIdx + 1], param || ' ');
          else if (op === 'shuffle') res = E.shuffleRows(rows, hasHdr);
          else if (op === 'sample') res = E.sampleRows(rows, parseInt(param, 10) || 5, false, hasHdr);
          else if (op === 'zscore') res = E.zScoreColumn(rows, colIdx, hasHdr);
          else if (op === 'minmax') res = E.minMaxColumn(rows, colIdx, hasHdr);
          else if (op === 'running') res = E.runningTotalAndCumPct(rows, colIdx, hasHdr);
          else if (op === 'rank') res = E.rankAndPercentile(rows, colIdx, hasHdr);
          else if (op === 'extract') res = E.extractEmailsAndUrlsFromRows(rows, colIdx, hasHdr);
          else if (op === 'padzero') res = E.padLeadingZeros(rows, colIdx, parseInt(param, 10) || 5, hasHdr);
          else if (op === 'eu2in' || op === 'in2can' || op === 'can2in') {
            const mode = op === 'eu2in' ? 'eu_to_canonical' : (op === 'in2can' ? 'in_to_canonical' : 'canonical_to_in');
            res = rows.map((r, ri) => {
              const nr = r.slice();
              if (!(hasHdr && ri === 0)) nr[colIdx] = E.convertLocaleNumber(nr[colIdx], mode);
              return nr;
            });
          }
          if (toNew) writeMatrixToNewSheet(`${sh.name}_${op}`, res);
          else writeMatrixInPlace(sh, r0, c0, res, oldRows, oldCols);
          toast(`Applied ${op} (${res.length} rows)`);
          closeS15Modal();
        });
      });

      byId('s15BoxPlotBtn')?.addEventListener('click', () => {
        const hasHdr = !!byId('s15HasHdr').checked;
        const start = hasHdr ? 1 : 0;
        const nCols = rows[0] ? rows[0].length : 0;
        const series = [];
        for (let c = 0; c < nCols; c++) {
          const vals = rows.slice(start).filter((r) => String(r[c] ?? '').trim() !== '').map((r) => Number(r[c])).filter(Number.isFinite);
          if (vals.length >= 2) series.push({ name: hasHdr ? String(rows[0][c] || `Col ${c + 1}`) : `Col ${c + 1}`, values: vals });
        }
        byId('s15ChartPreview').innerHTML = E.buildBoxWhiskerSvg(series);
      });

      byId('s15GanttBtn')?.addEventListener('click', () => {
        const hasHdr = !!byId('s15HasHdr').checked;
        const tasks = rows.slice(hasHdr ? 1 : 0).map((r) => ({ name: r[0], start: r[1], end: r[2], progress: r[3] || 0 }));
        byId('s15ChartPreview').innerHTML = E.buildGanttSvg(tasks);
      });

      byId('s15HideFormBtn')?.addEventListener('click', () => {
        const fb = byId('s5FormulaInput');
        if (!fb) return;
        const hidden = fb.classList.toggle('s15-hidden-formula');
        toast('Hidden Formula Mode ' + (hidden ? 'ON' : 'OFF'));
      });

      byId('s15VimBtn')?.addEventListener('click', () => {
        window.__sdsS15VimOn = !window.__sdsS15VimOn;
        toast('Vim Grid Nav (hjkl) ' + (window.__sdsS15VimOn ? 'ON' : 'OFF'));
      });

      byId('s15SplitBtn')?.addEventListener('click', () => {
        const ws = byId('s5SheetWorkspace');
        if (!ws) return;
        const on = ws.classList.toggle('s15-split-mode');
        toast('Split Grid View ' + (on ? 'ON' : 'OFF'));
      });
    });
  }

  // ---------- 5. Quick SQL-Lite, Dependency Tree, Sheet Diff & Broken Formula Audit Modal ----------
  function openSqlAuditModal() {
    const api = s5();
    const wb = api?.activeWb();
    const sh = api?.activeSheet();
    if (!wb || !sh) { toast('Open Sheet Studio first.'); return; }
    const sheetOpts = wb.sheets.map((s) => `<option value="${E.escHtml(s.id)}">${E.escHtml(s.name)}</option>`).join('');

    openS15Modal('Quick SQL-Lite, Dependency Tree, Sheet Diff & Formula Audit', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:12px;">
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#f8fafc;">
          <div style="font-weight:700;margin-bottom:4px;">Quick SQL-Lite Runner (Active Workbook Sheets)</div>
          <textarea id="s15SqlIn" rows="2" style="width:100%;font-family:monospace;border:1px solid #cbd5e1;border-radius:6px;padding:6px;">SELECT * FROM ${E.escHtml(sh.name)} LIMIT 20</textarea>
          <div style="display:flex;gap:6px;margin-top:6px;">
            <button id="s15SqlRunBtn" type="button" class="s7-btn" style="background:#0072B2;color:#fff;font-weight:600;">Run SQL</button>
            <button id="s15SqlToSheetBtn" type="button" class="s7-btn" style="background:#009E73;color:#fff;">Insert Result as New Sheet</button>
          </div>
          <div id="s15SqlOut" style="margin-top:8px;max-height:180px;overflow:auto;"></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
            <div style="font-weight:700;margin-bottom:6px;">Dependency Tree &amp; Broken Formulas</div>
            <div style="display:flex;gap:6px;margin-bottom:6px;">
              <button id="s15DepBtn" type="button" class="s7-btn">Active Cell Tree</button>
              <button id="s15AuditBtn" type="button" class="s7-btn">Audit Broken Formulas</button>
            </div>
            <div id="s15AuditOut" style="max-height:140px;overflow:auto;font-family:monospace;font-size:11px;"></div>
          </div>
          <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
            <div style="font-weight:700;margin-bottom:6px;">Sheet Diff (Compare Two Sheets)</div>
            <div style="display:flex;gap:4px;margin-bottom:6px;">
              <select id="s15DiffA" style="flex:1;border:1px solid #cbd5e1;border-radius:4px;padding:2px;">${sheetOpts}</select>
              <select id="s15DiffB" style="flex:1;border:1px solid #cbd5e1;border-radius:4px;padding:2px;">${sheetOpts}</select>
              <button id="s15DiffRunBtn" type="button" class="s7-btn">Diff</button>
            </div>
            <div id="s15DiffOut" style="max-height:140px;overflow:auto;font-family:monospace;font-size:11px;"></div>
          </div>
        </div>
      </div>
    `, () => {
      let lastSqlRes = null;

      function buildTablesMap() {
        const map = {};
        wb.sheets.forEach((s) => {
          const { rows } = getSheetMatrix(s, false);
          map[s.name] = rows;
        });
        return map;
      }

      byId('s15SqlRunBtn')?.addEventListener('click', () => {
        try {
          const res = E.runSqlLite(byId('s15SqlIn').value, buildTablesMap());
          lastSqlRes = res;
          const th = res.headers.map((h) => `<th style="border:1px solid #cbd5e1;padding:4px 6px;background:#f1f5f9;">${E.escHtml(h)}</th>`).join('');
          const tb = res.rows.slice(0, 100).map((r) => `<tr>${r.map((c) => `<td style="border:1px solid #e2e8f0;padding:4px 6px;">${E.escHtml(c)}</td>`).join('')}</tr>`).join('');
          byId('s15SqlOut').innerHTML = `<div style="margin-bottom:4px;color:#059669;">Returned ${res.rows.length} row(s)</div><table style="width:100%;border-collapse:collapse;font-size:11px;"><thead><tr>${th}</tr></thead><tbody>${tb}</tbody></table>`;
        } catch (err) {
          byId('s15SqlOut').innerHTML = `<div style="color:#dc2626;">${E.escHtml(err.message)}</div>`;
        }
      });

      byId('s15SqlToSheetBtn')?.addEventListener('click', () => {
        if (!lastSqlRes) { toast('Run a SQL query first.'); return; }
        writeMatrixToNewSheet('SQL_Result', [lastSqlRes.headers, ...lastSqlRes.rows]);
        toast(`Created SQL_Result (${lastSqlRes.rows.length} rows)`);
        closeS15Modal();
      });

      byId('s15DepBtn')?.addEventListener('click', () => {
        const st = api.getState();
        const r = st?.sel?.r1 || 0;
        const c = st?.sel?.c1 || 0;
        const tree = E.buildDependencyTree(sh, r, c, 4);
        const renderNodes = (nodes, indent) => nodes.map((n) => `${'  '.repeat(indent)}↳ ${n.label}${n.circular ? ' [CIRCULAR!]' : ''}\n${renderNodes(n.children || [], indent + 1)}`).join('');
        const text = `Root: ${tree.root.label}\nPrecedents:\n${renderNodes(tree.precedents, 1) || '  (none)\n'}Dependents (${tree.dependents.length}):\n${tree.dependents.map((d) => `  ← ${d.label}: ${d.formula}`).join('\n') || '  (none)'}`;
        byId('s15AuditOut').textContent = text;
      });

      byId('s15AuditBtn')?.addEventListener('click', () => {
        const st = api.getState();
        const comp = (st && st.computed && st.computed[sh.id]) || {};
        const issues = E.auditBrokenFormulas(sh, comp);
        if (!issues.length) { byId('s15AuditOut').innerHTML = '<span style="color:#059669;">0 broken formulas found!</span>'; return; }
        byId('s15AuditOut').innerHTML = issues.map((it) => `<div><strong>${E.escHtml(it.label)}</strong>: ${E.escHtml(it.error)} (<code>${E.escHtml(it.formula)}</code>)</div>`).join('');
      });

      byId('s15DiffRunBtn')?.addEventListener('click', () => {
        const sa = wb.sheets.find((s) => s.id === byId('s15DiffA').value);
        const sb = wb.sheets.find((s) => s.id === byId('s15DiffB').value);
        const diffs = E.diffSheets(sa, sb);
        if (!diffs.length) { byId('s15DiffOut').innerHTML = '<span style="color:#059669;">Sheets are identical!</span>'; return; }
        byId('s15DiffOut').innerHTML = diffs.slice(0, 80).map((d) => `<div><strong>${E.escHtml(d.label)}</strong> [${d.type}]: ${E.escHtml(d.before)} → ${E.escHtml(d.after)}</div>`).join('');
      });
    });
  }

  // ---------- 6. Shortcuts: Local Ctrl+; (#16), String-Cell Ctrl+' (#1), S11 Guard (#17), F4, Absolute Vim (#3) ----------
  function formatLocalIsoDate() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function bindS15Shortcuts() {
    document.addEventListener('keydown', (ev) => {
      const ws = byId('s5SheetWorkspace');
      if (!ws || ws.classList.contains('hidden')) return;
      const api = s5();
      if (!api) return;
      const st = api.getState();
      const sh = api.activeSheet();
      const target = ev.target;
      const isFormulaInput = target && (target.id === 's5FormulaInput' || target.id === 's5InlineEditor');

      // F4: cycle $A$1 -> A$1 -> $A1 -> A1 inside formula bar / inline editor
      if (ev.key === 'F4' && isFormulaInput && String(target.value || '').startsWith('=')) {
        ev.preventDefault();
        const res = E.cycleFormulaAnchorAtCursor(target.value, target.selectionStart || 0);
        target.value = res.text;
        target.setSelectionRange(res.start, res.end);
        return;
      }

      if (isFormulaInput || (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable))) return;

      // Ctrl+; -> insert today's LOCAL ISO date (#16, #17)
      if ((ev.ctrlKey || ev.metaKey) && ev.key === ';') {
        ev.preventDefault();
        if (window.__sdsV6S11?.isCellEditBlocked?.(sh, st.sel.r1, st.sel.c1)) return;
        const iso = formatLocalIsoDate();
        api.setCellValue(st.sel.r1, st.sel.c1, iso);
        api.recalcAndRender();
        toast(`Inserted date ${iso}`);
        return;
      }

      // Ctrl+' -> copy formula/value from cell directly above (#1, #17)
      if ((ev.ctrlKey || ev.metaKey) && ev.key === '\'') {
        ev.preventDefault();
        if (st.sel.r1 > 0 && sh) {
          if (window.__sdsV6S11?.isCellEditBlocked?.(sh, st.sel.r1, st.sel.c1)) return;
          const aboveRaw = E.readCellRaw(sh.cells?.[api.cellKey(st.sel.r1 - 1, st.sel.c1)]);
          if (aboveRaw !== '') {
            api.setCellValue(st.sel.r1, st.sel.c1, aboveRaw);
            api.recalcAndRender();
            toast('Copied cell from above');
          }
        }
        return;
      }

      // Optional Vim navigation (hjkl) using absolute (r, c, extend) coordinates (#3)
      if (window.__sdsS15VimOn && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        if (ev.key === 'h') { ev.preventDefault(); api.moveSelection(st.sel.r1, st.sel.c1 - 1, false); }
        else if (ev.key === 'j') { ev.preventDefault(); api.moveSelection(st.sel.r1 + 1, st.sel.c1, false); }
        else if (ev.key === 'k') { ev.preventDefault(); api.moveSelection(st.sel.r1 - 1, st.sel.c1, false); }
        else if (ev.key === 'l') { ev.preventDefault(); api.moveSelection(st.sel.r1, st.sel.c1 + 1, false); }
      }
    });
  }

  // ---------- 7. Mount Buttons in .s5-ribbon + Ctrl+K Commands ----------
  function mountS15RibbonButtons() {
    const ribbon = document.querySelector('#s5SheetWorkspace .s5-ribbon');
    if (!ribbon || byId('s15WrangleBtn')) return;
    const b1 = document.createElement('button');
    b1.id = 's15WrangleBtn';
    b1.type = 'button';
    b1.className = 's5-btn';
    b1.textContent = 'Wrangle';
    b1.title = 'Data Wrangling Studio, Box-Whisker/Gantt Charts & Grid Modes';
    b1.addEventListener('click', openWrangleModal);

    const b2 = document.createElement('button');
    b2.id = 's15SqlAuditBtn';
    b2.type = 'button';
    b2.className = 's5-btn';
    b2.textContent = 'SQL/Audit';
    b2.title = 'Quick SQL-Lite, Dependency Tree, Sheet Diff & Broken Formula Audit';
    b2.addEventListener('click', openSqlAuditModal);

    ribbon.appendChild(b1);
    ribbon.appendChild(b2);
  }

  window.__sdsExtraCommands = (window.__sdsExtraCommands || []).concat([
    { label: 'Sheet Studio: Open Data Wrangling Studio & Box-Whisker/Gantt Charts', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); openWrangleModal(); } },
    { label: 'Sheet Studio: Quick SQL-Lite, Dependency Tree & Sheet Diff', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); openSqlAuditModal(); } },
  ]);

  window.__sdsV6S15 = {
    version: 'v6.0-S15-B15',
    engine: E,
    openWrangleModal,
    openSqlAuditModal,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { mountS15RibbonButtons(); bindS15Shortcuts(); });
  } else {
    mountS15RibbonButtons();
    bindS15Shortcuts();
  }
})();
;

/* --- [block 25] id="s16SheetSciAiScript" --- */
;
/* =========================================================================
 * SDS PDF Studio v6 — Sprint S16 (B16 Hardened): Excel Scientific/Array Math & AI Intents Engine
 * Pure logic module (DOM-independent, zero eval/Function, 100% Node V8 testable)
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

  function isErrVal(v) {
    return typeof v === 'string' && /^#(?:DIV\/0!|VALUE!|REF!|NAME\?|N\/A|NUM!|CYCLE!|CALC!|ERR!)$/i.test(v.trim());
  }

  function isNonBlankNum(v) {
    if (v === '' || v == null || typeof v === 'boolean') return false;
    if (typeof v === 'string' && v.trim() === '') return false;
    return Number.isFinite(Number(v));
  }

  function to2D(val) {
    if (val && typeof val === 'object' && val.__range && Array.isArray(val.values)) {
      const rCount = Math.max(1, Number(val.rows) || 1);
      const cCount = Math.max(1, Number(val.cols) || Math.ceil(val.values.length / rCount));
      const mat = [];
      for (let r = 0; r < rCount; r++) {
        const row = [];
        for (let c = 0; c < cCount; c++) row.push(val.values[r * cCount + c] ?? '');
        mat.push(row);
      }
      return mat;
    }
    if (!Array.isArray(val)) return [[val]];
    if (!val.length) return [];
    return Array.isArray(val[0]) ? val.map((r) => r.slice()) : val.map((x) => [x]);
  }

  function unwrapFlat(val) {
    if (val && typeof val === 'object' && val.__range && Array.isArray(val.values)) return val.values.slice();
    if (Array.isArray(val)) return val.flat(Infinity);
    return [val];
  }

  function unwrapNums(val) {
    return unwrapFlat(val).filter(isNonBlankNum).map(Number);
  }

  // ---------- 1. Special Math Helpers (erf, Lanczos logGamma, Incomplete Gamma & Beta) ----------
  function erf(x) {
    const sign = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
    return sign * y;
  }

  function logGamma(z) {
    const p = [
      676.5203681218851, -1259.1392167224028, 771.32342877765313,
      -176.61502916214059, 12.507343278686905, -0.13857109526572012,
      9.9843695780195716e-6, 1.5056327351493116e-7,
    ];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
    z -= 1;
    let x = 0.99999999999980993;
    for (let i = 0; i < p.length; i++) x += p[i] / (z + i + 1);
    const t = z + p.length - 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }

  function regLowerGamma(a, x) {
    if (x <= 0) return 0;
    if (x < a + 1) {
      let ap = a, sum = 1 / a, del = sum;
      for (let n = 1; n <= 200; n++) {
        ap += 1;
        del *= x / ap;
        sum += del;
        if (Math.abs(del) < Math.abs(sum) * 1e-12) break;
      }
      return Math.min(1, Math.max(0, sum * Math.exp(-x + a * Math.log(x) - logGamma(a))));
    }
    return 1 - regUpperGamma(a, x);
  }

  function regUpperGamma(a, x) {
    if (x <= 0) return 1;
    if (x < a + 1) return 1 - regLowerGamma(a, x);
    let b = x + 1 - a, c = 1 / 1e-30, d = 1 / b, h = d;
    for (let i = 1; i <= 200; i++) {
      const an = -i * (i - a);
      b += 2;
      d = an * d + b;
      if (Math.abs(d) < 1e-30) d = 1e-30;
      c = b + an / c;
      if (Math.abs(c) < 1e-30) c = 1e-30;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-12) break;
    }
    return Math.min(1, Math.max(0, Math.exp(-x + a * Math.log(x) - logGamma(a)) * h));
  }

  function betacf(a, b, x) {
    const qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - (qab * x) / qap;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= 200; m++) {
      const m2 = 2 * m;
      let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30;
      c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30;
      d = 1 / d; h *= d * c;
      aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30;
      c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-12) break;
    }
    return h;
  }

  function regIncBeta(a, b, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    if (x < (a + 1) / (a + b + 2)) return (bt * betacf(a, b, x)) / a;
    return 1 - (bt * betacf(b, a, 1 - x)) / b;
  }

  // ---------- 2. OLS Regression (zero-variance Y -> r/rsq = #DIV/0! — #3) ----------
  function olsRegression(yVal, xVal) {
    const ys = unwrapFlat(yVal);
    const xs = unwrapFlat(xVal);
    if (ys.length !== xs.length) return { error: '#N/A' };
    const pairs = [];
    for (let i = 0; i < ys.length; i++) {
      if (isNonBlankNum(ys[i]) && isNonBlankNum(xs[i])) pairs.push([Number(xs[i]), Number(ys[i])]);
    }
    const n = pairs.length;
    if (n < 2) return { error: '#DIV/0!' };
    const mx = pairs.reduce((a, p) => a + p[0], 0) / n;
    const my = pairs.reduce((a, p) => a + p[1], 0) / n;
    let sxx = 0, syy = 0, sxy = 0;
    for (const [x, y] of pairs) {
      sxx += (x - mx) ** 2;
      syy += (y - my) ** 2;
      sxy += (x - mx) * (y - my);
    }
    if (sxx === 0) return { error: '#DIV/0!' };
    const slope = sxy / sxx;
    const intercept = my - slope * mx;
    if (syy === 0) return { slope, intercept, r: '#DIV/0!', rsq: '#DIV/0!', n };
    const r = sxy / Math.sqrt(sxx * syy);
    const rsq = r * r;
    return { slope, intercept, r, rsq, n };
  }

  function slope(yVal, xVal) { const r = olsRegression(yVal, xVal); return r.error || r.slope; }
  function intercept(yVal, xVal) { const r = olsRegression(yVal, xVal); return r.error || r.intercept; }
  function rsq(yVal, xVal) { const r = olsRegression(yVal, xVal); return r.error || r.rsq; }
  function forecast(xTarget, yVal, xVal) {
    const x = Number(xTarget);
    if (!Number.isFinite(x)) return '#VALUE!';
    const r = olsRegression(yVal, xVal);
    return r.error || (r.intercept + r.slope * x);
  }

  // ---------- 3. Probability Distributions ----------
  function normDist(x, mean, sd, cumulative) {
    const xv = Number(x), m = Number(mean), s = Number(sd);
    if (!Number.isFinite(xv) || !Number.isFinite(m) || !Number.isFinite(s)) return '#VALUE!';
    if (s <= 0) return '#NUM!';
    const z = (xv - m) / s;
    if (cumulative === true || cumulative === 1 || String(cumulative).toUpperCase() === 'TRUE') {
      return 0.5 * (1 + erf(z / Math.SQRT2));
    }
    return Math.exp(-0.5 * z * z) / (s * Math.sqrt(2 * Math.PI));
  }

  function normSDist(z, cumulative) {
    return normDist(z, 0, 1, (cumulative === undefined || cumulative === '') ? true : cumulative);
  }

  function normSInv(p) {
    if (p <= 0 || p >= 1) return '#NUM!';
    const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
    const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
    const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
    const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
    const plow = 0.02425, phigh = 1 - plow;
    let q, r;
    if (p < plow) {
      q = Math.sqrt(-2 * Math.log(p));
      return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    if (p <= phigh) {
      q = p - 0.5;
      r = q * q;
      return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
        (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
    }
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }

  function normInv(p, mean, sd) {
    const pv = Number(p), m = Number(mean), s = Number(sd);
    if (!Number.isFinite(pv) || !Number.isFinite(m) || !Number.isFinite(s)) return '#VALUE!';
    if (pv <= 0 || pv >= 1 || s <= 0) return '#NUM!';
    const z = normSInv(pv);
    return typeof z === 'string' ? z : m + s * z;
  }

  function poissonDist(x, mean, cumulative) {
    const k = Math.trunc(Number(x)), lam = Number(mean);
    if (!Number.isFinite(k) || !Number.isFinite(lam)) return '#VALUE!';
    if (k < 0 || lam < 0) return '#NUM!';
    const isCum = cumulative === true || cumulative === 1 || String(cumulative).toUpperCase() === 'TRUE';
    if (lam === 0) return (isCum || k === 0) ? 1 : 0;
    if (isCum) return regUpperGamma(k + 1, lam);
    return Math.exp(k * Math.log(lam) - lam - logGamma(k + 1));
  }

  function binomDist(kVal, nVal, pVal, cumulative) {
    const k = Math.trunc(Number(kVal)), n = Math.trunc(Number(nVal)), p = Number(pVal);
    if (!Number.isFinite(k) || !Number.isFinite(n) || !Number.isFinite(p)) return '#VALUE!';
    if (n < 0 || k < 0 || k > n || p < 0 || p > 1) return '#NUM!';
    const isCum = cumulative === true || cumulative === 1 || String(cumulative).toUpperCase() === 'TRUE';
    const pmf = (i) => {
      if (p === 0) return i === 0 ? 1 : 0;
      if (p === 1) return i === n ? 1 : 0;
      return Math.exp(logGamma(n + 1) - logGamma(i + 1) - logGamma(n - i + 1) + i * Math.log(p) + (n - i) * Math.log(1 - p));
    };
    if (!isCum) return pmf(k);
    let sum = 0;
    for (let i = 0; i <= k; i++) sum += pmf(i);
    return Math.min(1, sum);
  }

  // ---------- 4. Hypothesis Testing (T.TEST, CHISQ.TEST, Z.TEST) ----------
  function tTest(arr1Val, arr2Val, tails, type) {
    const a1 = unwrapNums(arr1Val);
    const a2 = unwrapNums(arr2Val);
    const tMode = Math.trunc(Number(tails));
    const kind = Math.trunc(Number(type));
    if ((tMode !== 1 && tMode !== 2) || (kind < 1 || kind > 3)) return '#NUM!';
    if (a1.length < 2 || a2.length < 2) return '#DIV/0!';

    let tStat = 0, df = 1;
    if (kind === 1) {
      if (a1.length !== a2.length) return '#N/A';
      const diffs = a1.map((v, i) => v - a2[i]);
      const n = diffs.length;
      const m = diffs.reduce((s, d) => s + d, 0) / n;
      const v = diffs.reduce((s, d) => s + (d - m) ** 2, 0) / (n - 1);
      if (v === 0) return '#DIV/0!';
      tStat = Math.abs(m / Math.sqrt(v / n));
      df = n - 1;
    } else {
      const n1 = a1.length, n2 = a2.length;
      const m1 = a1.reduce((s, x) => s + x, 0) / n1;
      const m2 = a2.reduce((s, x) => s + x, 0) / n2;
      const v1 = a1.reduce((s, x) => s + (x - m1) ** 2, 0) / (n1 - 1);
      const v2 = a2.reduce((s, x) => s + (x - m2) ** 2, 0) / (n2 - 1);
      if (kind === 2) {
        const sp2 = (((n1 - 1) * v1) + ((n2 - 1) * v2)) / (n1 + n2 - 2);
        if (sp2 === 0) return '#DIV/0!';
        tStat = Math.abs((m1 - m2) / Math.sqrt(sp2 * (1 / n1 + 1 / n2)));
        df = n1 + n2 - 2;
      } else {
        const se2 = v1 / n1 + v2 / n2;
        if (se2 === 0) return '#DIV/0!';
        tStat = Math.abs((m1 - m2) / Math.sqrt(se2));
        df = (se2 * se2) / (((v1 / n1) ** 2) / (n1 - 1) + ((v2 / n2) ** 2) / (n2 - 1));
      }
    }
    const twoTail = regIncBeta(df / 2, 0.5, df / (df + tStat * tStat));
    return tMode === 1 ? twoTail / 2 : twoTail;
  }

  // Blank-safe CHISQ.TEST (#13)
  function chisqTest(actualVal, expectedVal) {
    const A = to2D(actualVal);
    const E = to2D(expectedVal);
    if (A.length !== E.length || !A.length || A[0].length !== E[0].length) return '#N/A';
    const r = A.length, c = A[0].length;
    let chi2 = 0;
    for (let i = 0; i < r; i++) {
      for (let j = 0; j < c; j++) {
        if (!isNonBlankNum(A[i][j]) || !isNonBlankNum(E[i][j])) return '#VALUE!';
        const a = Number(A[i][j]), e = Number(E[i][j]);
        if (e <= 0) return '#DIV/0!';
        chi2 += ((a - e) ** 2) / e;
      }
    }
    const df = (r > 1 && c > 1) ? (r - 1) * (c - 1) : Math.max(1, r * c - 1);
    return regUpperGamma(df / 2, chi2 / 2);
  }

  function zTest(arrVal, xVal, sigmaVal) {
    const nums = unwrapNums(arrVal);
    const x = Number(xVal);
    if (!nums.length) return '#N/A';
    if (!Number.isFinite(x)) return '#VALUE!';
    const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
    let sd;
    if (sigmaVal !== undefined && sigmaVal !== '' && sigmaVal != null) {
      sd = Number(sigmaVal);
    } else {
      if (nums.length < 2) return '#DIV/0!';
      sd = Math.sqrt(nums.reduce((a, b) => a + (b - mean) ** 2, 0) / (nums.length - 1));
    }
    if (!Number.isFinite(sd) || sd <= 0) return '#DIV/0!';
    const z = (mean - x) / (sd / Math.sqrt(nums.length));
    return 1 - normSDist(z, true);
  }

  // ---------- 5. Small Matrix Math (scale-relative pivot threshold — #10) ----------
  function toNumMatrix(val) {
    const m = to2D(val);
    if (!m.length || !m[0].length) return null;
    const out = [];
    for (const row of m) {
      const nr = [];
      for (const cell of row) {
        if (!isNonBlankNum(cell)) return null;
        nr.push(Number(cell));
      }
      out.push(nr);
    }
    return out;
  }

  function matrixMaxAbs(M) {
    let maxA = 0;
    for (const r of M) for (const v of r) if (Math.abs(v) > maxA) maxA = Math.abs(v);
    return maxA;
  }

  function mmult(aVal, bVal) {
    const A = toNumMatrix(aVal), B = toNumMatrix(bVal);
    if (!A || !B || A[0].length !== B.length) return '#VALUE!';
    const m = A.length, k = A[0].length, n = B[0].length;
    const out = Array.from({ length: m }, () => Array(n).fill(0));
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        let s = 0;
        for (let p = 0; p < k; p++) s += A[i][p] * B[p][j];
        out[i][j] = Number(s.toPrecision(12));
      }
    }
    return out;
  }

  function mdeterm(aVal) {
    const A = toNumMatrix(aVal);
    if (!A || A.length !== A[0].length) return '#VALUE!';
    const n = A.length;
    const maxA = matrixMaxAbs(A);
    if (maxA === 0) return 0;
    const eps = 1e-12 * maxA;
    const M = A.map((r) => r.slice());
    let det = 1;
    for (let i = 0; i < n; i++) {
      let pivot = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[pivot][i])) pivot = r;
      if (Math.abs(M[pivot][i]) <= eps) return 0;
      if (pivot !== i) { [M[i], M[pivot]] = [M[pivot], M[i]]; det = -det; }
      det *= M[i][i];
      for (let r = i + 1; r < n; r++) {
        const f = M[r][i] / M[i][i];
        for (let c = i; c < n; c++) M[r][c] -= f * M[i][c];
      }
    }
    return Number(det.toPrecision(12));
  }

  function minverse(aVal) {
    const A = toNumMatrix(aVal);
    if (!A || A.length !== A[0].length) return '#VALUE!';
    const n = A.length;
    const maxA = matrixMaxAbs(A);
    if (maxA === 0) return '#NUM!';
    const eps = 1e-12 * maxA;
    const aug = A.map((r, i) => r.concat(Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))));
    for (let i = 0; i < n; i++) {
      let pivot = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(aug[r][i]) > Math.abs(aug[pivot][i])) pivot = r;
      if (Math.abs(aug[pivot][i]) <= eps) return '#NUM!';
      if (pivot !== i) [aug[i], aug[pivot]] = [aug[pivot], aug[i]];
      const div = aug[i][i];
      for (let c = 0; c < 2 * n; c++) aug[i][c] /= div;
      for (let r = 0; r < n; r++) {
        if (r === i) continue;
        const f = aug[r][i];
        for (let c = 0; c < 2 * n; c++) aug[r][c] -= f * aug[i][c];
      }
    }
    return aug.map((r) => r.slice(n).map((v) => Number(v.toPrecision(12))));
  }

  function transpose(aVal) {
    const A = to2D(aVal);
    if (!A.length) return [];
    const r = A.length, c = Math.max(...A.map((row) => row.length));
    return Array.from({ length: c }, (_, j) => Array.from({ length: r }, (_, i) => A[i][j] ?? ''));
  }

  // ---------- 6. Irregular Cash Flows: XNPV & XIRR (Excel epoch aligned #1, strict validation #8, unsorted guard #11) ----------
  function parseDateDays(d) {
    if (isNonBlankNum(d)) {
      return Number(d);
    }
    const ms = Date.parse(String(d || '').trim());
    if (!Number.isFinite(ms)) return NaN;
    // Align Unix epoch (1970-01-01) to Excel serial date epoch (1899-12-30) via +25569 (#1)
    return ms / 86400000 + 25569;
  }

  function xnpv(rateVal, valuesVal, datesVal) {
    if (!isNonBlankNum(rateVal)) return '#VALUE!';
    const r = Number(rateVal);
    const rawVals = unwrapFlat(valuesVal);
    const rawDates = unwrapFlat(datesVal);
    if (!Number.isFinite(r) || r <= -1) return '#NUM!';
    if (!rawVals.length || rawVals.length !== rawDates.length) return '#NUM!';
    if (rawVals.some((v) => !isNonBlankNum(v))) return '#VALUE!';
    const vals = rawVals.map(Number);
    const dates = rawDates.map(parseDateDays);
    if (dates.some((d) => !Number.isFinite(d))) return '#VALUE!';
    const d0 = dates[0];
    if (dates.some((d) => d < d0)) return '#NUM!';
    let npv = 0;
    for (let i = 0; i < vals.length; i++) {
      npv += vals[i] / Math.pow(1 + r, (dates[i] - d0) / 365);
    }
    return Number(npv.toFixed(8));
  }

  function xirr(valuesVal, datesVal, guessVal) {
    const rawVals = unwrapFlat(valuesVal);
    const rawDates = unwrapFlat(datesVal);
    if (rawVals.length < 2 || rawVals.length !== rawDates.length) return '#NUM!';
    if (rawVals.some((v) => !isNonBlankNum(v))) return '#VALUE!';
    const vals = rawVals.map(Number);
    const dates = rawDates.map(parseDateDays);
    if (dates.some((d) => !Number.isFinite(d))) return '#VALUE!';
    const d0 = dates[0];
    if (dates.some((d) => d < d0)) return '#NUM!';
    const hasPos = vals.some((v) => v > 0);
    const hasNeg = vals.some((v) => v < 0);
    if (!hasPos || !hasNeg) return '#NUM!';
    const f = (rate) => vals.reduce((acc, v, i) => acc + v / Math.pow(1 + rate, (dates[i] - d0) / 365), 0);
    const df = (rate) => vals.reduce((acc, v, i) => {
      const t = (dates[i] - d0) / 365;
      return acc - (t * v) / Math.pow(1 + rate, t + 1);
    }, 0);

    let r = isNonBlankNum(guessVal) ? Number(guessVal) : 0.1;
    for (let iter = 0; iter < 80; iter++) {
      const y = f(r);
      if (Math.abs(y) < 1e-7) return Number(r.toFixed(8));
      const dy = df(r);
      if (!Number.isFinite(dy) || Math.abs(dy) < 1e-12) break;
      const next = r - y / dy;
      if (!Number.isFinite(next) || next <= -0.999999) break;
      if (Math.abs(next - r) < 1e-9) return Number(next.toFixed(8));
      r = next;
    }
    let lo = -0.99, hi = 10;
    let flo = f(lo), fhi = f(hi);
    if (flo * fhi > 0) return '#NUM!';
    for (let iter = 0; iter < 120; iter++) {
      const mid = (lo + hi) / 2;
      const fmid = f(mid);
      if (Math.abs(fmid) < 1e-7 || (hi - lo) < 1e-9) return Number(mid.toFixed(8));
      if (flo * fmid <= 0) { hi = mid; fhi = fmid; }
      else { lo = mid; flo = fmid; }
    }
    return '#NUM!';
  }

  // ---------- 7. Array Shapers (TOCOL/TOROW ignore modes 0..3 #2, TAKE 0 -> #CALC! #12) ----------
  function filterFlatIgnore(flat, ignoreMode) {
    const ign = Math.trunc(Number(ignoreMode) || 0);
    return flat.filter((v) => {
      const isBlank = v === '' || v == null || (typeof v === 'string' && v.trim() === '');
      const isErr = isErrVal(v);
      if (ign === 1) return !isBlank;
      if (ign === 2) return !isErr;
      if (ign === 3) return !isBlank && !isErr;
      return true;
    });
  }

  function tocol(matVal, ignoreMode) {
    return filterFlatIgnore(unwrapFlat(matVal), ignoreMode).map((v) => [v]);
  }

  function torow(matVal, ignoreMode) {
    return [filterFlatIgnore(unwrapFlat(matVal), ignoreMode)];
  }

  function wraprows(vecVal, wrapCount, padWith) {
    const n = Math.trunc(Number(wrapCount));
    if (!Number.isFinite(n) || n < 1) return '#NUM!';
    const flat = unwrapFlat(vecVal);
    const pad = padWith === undefined ? '#N/A' : padWith;
    const out = [];
    for (let i = 0; i < flat.length; i += n) {
      const row = flat.slice(i, i + n);
      while (row.length < n) row.push(pad);
      out.push(row);
    }
    return out;
  }

  function wrapcols(vecVal, wrapCount, padWith) {
    const rows = wraprows(vecVal, wrapCount, padWith);
    return Array.isArray(rows) ? transpose(rows) : rows;
  }

  function vstack() {
    const mats = Array.from(arguments).map(to2D);
    const maxCols = Math.max(0, ...mats.flat().map((r) => r.length));
    const out = [];
    for (const m of mats) {
      for (const r of m) {
        out.push(r.length < maxCols ? r.concat(Array(maxCols - r.length).fill('#N/A')) : r.slice());
      }
    }
    return out;
  }

  function hstack() {
    const mats = Array.from(arguments).map(to2D);
    const maxRows = Math.max(0, ...mats.map((m) => m.length));
    const out = [];
    for (let r = 0; r < maxRows; r++) {
      let row = [];
      for (const m of mats) {
        const w = m[0] ? m[0].length : 0;
        row = row.concat(r < m.length ? m[r] : Array(w).fill('#N/A'));
      }
      out.push(row);
    }
    return out;
  }

  function take(matVal, rowsArg, colsArg) {
    const m = to2D(matVal);
    const rN = rowsArg === undefined || rowsArg === '' ? m.length : Math.trunc(Number(rowsArg));
    const cN = colsArg === undefined || colsArg === '' ? (m[0] ? m[0].length : 0) : Math.trunc(Number(colsArg));
    if (rN === 0 || cN === 0) return '#CALC!';
    const slicedRows = rN > 0 ? m.slice(0, rN) : m.slice(Math.max(0, m.length + rN));
    return slicedRows.map((row) => (cN > 0 ? row.slice(0, cN) : row.slice(Math.max(0, row.length + cN))));
  }

  function drop(matVal, rowsArg, colsArg) {
    const m = to2D(matVal);
    const rN = rowsArg === undefined || rowsArg === '' ? 0 : Math.trunc(Number(rowsArg));
    const cN = colsArg === undefined || colsArg === '' ? 0 : Math.trunc(Number(colsArg));
    const slicedRows = rN >= 0 ? m.slice(rN) : m.slice(0, Math.max(0, m.length + rN));
    const out = slicedRows.map((row) => (cN >= 0 ? row.slice(cN) : row.slice(0, Math.max(0, row.length + cN))));
    if (!out.length || !out[0].length) return '#CALC!';
    return out;
  }

  // ---------- 8. Functional Combinators (blank-safe SCAN/REDUCE #6, empty agg #14, initVal guard #15) ----------
  function applyAggOp(nums, op) {
    const u = String(op || 'SUM').trim().toUpperCase();
    if (!nums.length) {
      if (u === 'SUM' || u === 'COUNT') return 0;
      if (u === 'PRODUCT') return 1;
      if (u === 'AVG' || u === 'AVERAGE') return '#DIV/0!';
      return '';
    }
    if (u === 'SUM') return nums.reduce((a, b) => a + b, 0);
    if (u === 'AVG' || u === 'AVERAGE') return nums.reduce((a, b) => a + b, 0) / nums.length;
    if (u === 'MIN') return Math.min(...nums);
    if (u === 'MAX') return Math.max(...nums);
    if (u === 'COUNT') return nums.length;
    if (u === 'PRODUCT') return nums.reduce((a, b) => a * b, 1);
    return '#NAME?';
  }

  function applyUnaryOp(val, op) {
    const u = String(op || '').trim().toUpperCase();
    const n = Number(val);
    if (u === 'ABS') return isNonBlankNum(val) ? Math.abs(n) : '#VALUE!';
    if (u === 'SQRT') return isNonBlankNum(val) && n >= 0 ? Math.sqrt(n) : '#NUM!';
    if (u === 'SQUARE') return isNonBlankNum(val) ? n * n : '#VALUE!';
    if (u === 'DOUBLE') return isNonBlankNum(val) ? n * 2 : '#VALUE!';
    if (u === 'UPPER') return String(val ?? '').toUpperCase();
    if (u === 'LOWER') return String(val ?? '').toLowerCase();
    if (root.__sdsV6S15Engine && typeof root.__sdsV6S15Engine.evalLambdaLite === 'function') {
      return root.__sdsV6S15Engine.evalLambdaLite(['x'], String(op), [n]);
    }
    return '#NAME?';
  }

  function applyBinaryOp(acc, val, op) {
    if (isErrVal(acc)) return acc;
    const u = String(op || 'SUM').trim().toUpperCase();
    const a = Number(acc), b = Number(val);
    if (u === 'SUM' || u === '+') return a + b;
    if (u === 'PRODUCT' || u === '*') return a * b;
    if (u === 'MAX') return Math.max(a, b);
    if (u === 'MIN') return Math.min(a, b);
    if (root.__sdsV6S15Engine && typeof root.__sdsV6S15Engine.evalLambdaLite === 'function') {
      return root.__sdsV6S15Engine.evalLambdaLite(['a', 'x'], String(op), [a, b]);
    }
    return '#NAME?';
  }

  function byrow(matVal, op) {
    return to2D(matVal).map((row) => [applyAggOp(row.filter(isNonBlankNum).map(Number), op)]);
  }

  function bycol(matVal, op) {
    const tr = transpose(matVal);
    return [tr.map((col) => applyAggOp(col.filter(isNonBlankNum).map(Number), op))];
  }

  function mapArray(matVal, op) {
    return to2D(matVal).map((row) => row.map((v) => applyUnaryOp(v, op)));
  }

  function scanArray(initVal, vecVal, op) {
    if (!isNonBlankNum(initVal)) return '#VALUE!';
    const flat = unwrapFlat(vecVal);
    let acc = Number(initVal);
    return flat.map((v) => {
      if (isErrVal(acc)) return [acc];
      if (!isNonBlankNum(v)) return [acc];
      acc = applyBinaryOp(acc, Number(v), op);
      return [acc];
    });
  }

  function reduceArray(initVal, vecVal, op) {
    if (!isNonBlankNum(initVal)) return '#VALUE!';
    const flat = unwrapFlat(vecVal);
    let acc = Number(initVal);
    for (const v of flat) {
      if (!isNonBlankNum(v)) continue;
      acc = applyBinaryOp(acc, Number(v), op);
      if (isErrVal(acc)) return acc;
    }
    return acc;
  }

  // ---------- 9. Text Utilities (ENCODEURL, CLEAN, REPT, SUBSTITUTE) ----------
  function encodeUrl(text) {
    return encodeURIComponent(String(text == null ? '' : text));
  }

  function cleanText(text) {
    return String(text == null ? '' : text).replace(/[\x00-\x1F]/g, '');
  }

  function reptText(text, times) {
    const s = String(text == null ? '' : text);
    const n = Math.trunc(Number(times));
    if (!Number.isFinite(n) || n < 0) return '#VALUE!';
    if (n === 0 || !s.length) return '';
    if (s.length * n > 32767) return '#VALUE!';
    return s.repeat(n);
  }

  function substituteText(text, oldStr, newStr, instanceNum) {
    const s = String(text == null ? '' : text);
    const o = String(oldStr == null ? '' : oldStr);
    const r = String(newStr == null ? '' : newStr);
    if (!o) return s;
    if (instanceNum === undefined || instanceNum === '' || instanceNum == null) {
      return s.split(o).join(r);
    }
    const inst = Math.trunc(Number(instanceNum));
    if (!Number.isFinite(inst) || inst < 1) return '#VALUE!';
    let idx = -1, count = 0, from = 0;
    while ((idx = s.indexOf(o, from)) !== -1) {
      count++;
      if (count === inst) return s.slice(0, idx) + r + s.slice(idx + o.length);
      from = idx + o.length;
    }
    return s;
  }

  // ---------- 10. 7 Offline Excel AI Intents ----------
  function matchExcelAiIntent(prompt) {
    const q = String(prompt || '').trim().toLowerCase();
    if (!q) return null;
    if (/summar|profile|describe|stats/.test(q)) return 'summarize_dataset';
    if (/outlier|anomal|iqr|z[\s-]*score/.test(q)) return 'flag_outliers';
    if (/regress|ols|slope|forecast|trend/.test(q)) return 'ols_regression';
    if (/pivot|group\s*by|breakdown/.test(q)) return 'auto_pivot';
    if (/clean|standardi[sz]e|trim|strip/.test(q)) return 'clean_sheet';
    if (/xirr|xnpv|cash\s*flow|payback|irr/.test(q)) return 'cashflow_audit';
    if (/formula|how\s*to\s*write|write\s*=/.test(q)) return 'nl_to_formula';
    return null;
  }

  function quantileInc(sorted, p) {
    const pos = (sorted.length - 1) * p;
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    if (lo === hi) return sorted[lo];
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  }

  function aiSummarizeDataset(rows, hasHeader) {
    const hdr = ['Column', 'Type', 'Non-Empty', 'Blanks', 'Mean', 'Median', 'StdDev', 'Min', 'Max', 'Top Value'];
    if (!Array.isArray(rows) || !rows.length || (hasHeader && rows.length < 2)) return [hdr];
    const start = hasHeader ? 1 : 0;
    const nCols = Math.max(...rows.map((r) => r.length));
    const out = [hdr];
    for (let c = 0; c < nCols; c++) {
      const colName = hasHeader ? String(rows[0][c] || `Col ${c + 1}`) : `Col ${c + 1}`;
      const vals = rows.slice(start).map((r) => r[c] ?? '');
      const nonEmpty = vals.filter((v) => String(v).trim() !== '');
      const blanks = vals.length - nonEmpty.length;
      const nums = nonEmpty.filter(isNonBlankNum).map(Number).sort((a, b) => a - b);
      const isNumCol = nums.length >= nonEmpty.length * 0.6 && nums.length > 0;
      const freq = new Map();
      nonEmpty.forEach((v) => freq.set(String(v), (freq.get(String(v)) || 0) + 1));
      const topEntry = Array.from(freq.entries()).sort((a, b) => b[1] - a[1])[0];
      if (isNumCol) {
        const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
        const med = quantileInc(nums, 0.5);
        const sd = Math.sqrt(nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length);
        out.push([colName, 'Numeric', nonEmpty.length, blanks, Number(mean.toFixed(4)), Number(med.toFixed(4)), Number(sd.toFixed(4)), nums[0], nums[nums.length - 1], topEntry ? topEntry[0] : '']);
      } else {
        out.push([colName, 'Text', nonEmpty.length, blanks, '', '', '', '', '', topEntry ? `${topEntry[0]} (${topEntry[1]})` : '']);
      }
    }
    return out;
  }

  // Linear quartile interpolation (R-7 / QUARTILE.INC — #16)
  function aiFlagOutliers(rows, hasHeader) {
    if (!Array.isArray(rows) || !rows.length) return [];
    const start = hasHeader ? 1 : 0;
    const nCols = Math.max(...rows.map((r) => r.length));
    const colStats = [];
    for (let c = 0; c < nCols; c++) {
      const nums = rows.slice(start).map((r) => r[c]).filter(isNonBlankNum).map(Number).sort((a, b) => a - b);
      if (nums.length >= 4) {
        const q1 = quantileInc(nums, 0.25);
        const q3 = quantileInc(nums, 0.75);
        const iqr = q3 - q1;
        colStats[c] = { lo: q1 - 1.5 * iqr, hi: q3 + 1.5 * iqr };
      }
    }
    return rows.map((r, ri) => {
      const out = r.slice();
      if (hasHeader && ri === 0) { out.push('Outlier Flag'); return out; }
      const flags = [];
      for (let c = 0; c < nCols; c++) {
        if (!colStats[c] || !isNonBlankNum(r[c])) continue;
        const n = Number(r[c]);
        if (n < colStats[c].lo || n > colStats[c].hi) {
          flags.push(hasHeader ? String(rows[0][c] || `C${c + 1}`) : `C${c + 1}`);
        }
      }
      out.push(flags.length ? `OUTLIER (${flags.join(', ')})` : 'OK');
      return out;
    });
  }

  function aiAutoPivotSummary(rows, catCol, valCol, hasHeader) {
    const start = hasHeader ? 1 : 0;
    const groups = new Map();
    for (let r = start; r < rows.length; r++) {
      const key = String(rows[r][catCol] ?? '(Blank)').trim() || '(Blank)';
      if (!groups.has(key)) groups.set(key, []);
      if (isNonBlankNum(rows[r][valCol])) groups.get(key).push(Number(rows[r][valCol]));
    }
    const out = [['Category', 'Count', 'Sum', 'Average', 'Min', 'Max']];
    for (const [k, nums] of groups.entries()) {
      const sum = nums.reduce((a, b) => a + b, 0);
      out.push([
        k, nums.length, Number(sum.toFixed(4)),
        nums.length ? Number((sum / nums.length).toFixed(4)) : 0,
        nums.length ? Math.min(...nums) : 0,
        nums.length ? Math.max(...nums) : 0,
      ]);
    }
    return out;
  }

  // Handles leading minus before currency symbol (-$1,234.56, -₹ 500 — #9)
  function aiCleanStandardizeSheet(rows, hasHeader) {
    const cleaned = (rows || []).map((r, ri) => r.map((cell) => {
      const s = cleanText(cell).replace(/\s+/g, ' ').trim();
      if (hasHeader && ri === 0) return s;
      if (/^(?:-\s*[₹$€]\s*|[₹$€]\s*-?)[\d,]+(?:\.\d+)?$/.test(s)) {
        const n = Number(s.replace(/[₹$€,\s]/g, ''));
        if (Number.isFinite(n)) return String(n);
      }
      return s;
    }));
    return cleaned.filter((r, ri) => (hasHeader && ri === 0) || r.some((c) => c !== ''));
  }

  // Improved forecast range order & distribution intents (#17)
  function aiNaturalLanguageToFormula(prompt) {
    const q = String(prompt || '').trim();
    const low = q.toLowerCase();
    const rangeM = q.match(/[A-Z]+\d+:[A-Z]+\d+/gi) || [];
    const r1 = rangeM[0] || 'A2:A20';
    const r2 = rangeM[1] || 'B2:B20';
    if (/xirr/.test(low)) return `=XIRR(${r2}, ${r1})`;
    if (/xnpv/.test(low)) return `=XNPV(0.10, ${r2}, ${r1})`;
    if (/normal|norm/.test(low)) return `=NORM.DIST(0, 0, 1, TRUE)`;
    if (/poisson/.test(low)) return `=POISSON.DIST(3, 2.5, TRUE)`;
    if (/binom/.test(low)) return `=BINOM.DIST(3, 10, 0.5, TRUE)`;
    if (/slope|regression/.test(low)) return `=SLOPE(${r2}, ${r1})`;
    if (/r[\s-]*sq|r2/.test(low)) return `=RSQ(${r2}, ${r1})`;
    if (/forecast/.test(low)) return `=FORECAST(25, ${r1}, ${r2})`;
    if (/t[\s.-]*test/.test(low)) return `=T.TEST(${r1}, ${r2}, 2, 3)`;
    if (/chi/.test(low)) return `=CHISQ.TEST(${r1}, ${r2})`;
    if (/sum.*where|sumif/.test(low)) return `=SUMIF(${r1}, "Criteria", ${r2})`;
    if (/count.*where|countif/.test(low)) return `=COUNTIF(${r1}, "Criteria")`;
    if (/average|avg/.test(low)) return `=AVERAGE(${r1})`;
    if (/unique/.test(low)) return `=UNIQUE(${r1})`;
    if (/sparkline/.test(low)) return `=SPARKLINE(${r1})`;
    return `=SUM(${r1})`;
  }

  // Chronological sort + negative-to-positive transition payback (#7)
  function aiCashFlowAudit(rows, dateCol, amtCol, discountRate, hasHeader) {
    const start = hasHeader ? 1 : 0;
    const entries = [];
    for (let r = start; r < rows.length; r++) {
      const d = rows[r][dateCol], v = rows[r][amtCol];
      const dayNum = parseDateDays(d);
      if (String(d ?? '').trim() !== '' && Number.isFinite(dayNum) && isNonBlankNum(v)) {
        entries.push({ rawDate: d, dayNum, val: Number(v) });
      }
    }
    if (entries.length < 2) return { error: 'Need at least 2 valid Date & Cashflow rows.' };
    entries.sort((a, b) => a.dayNum - b.dayNum);
    const dates = entries.map((e) => e.rawDate);
    const vals = entries.map((e) => e.val);
    const net = vals.reduce((a, b) => a + b, 0);
    const irr = xirr(vals, dates, 0.1);
    const npv = xnpv(Number.isFinite(Number(discountRate)) ? Number(discountRate) : 0.1, vals, dates);
    let cum = 0, paybackRow = 'Not reached';
    for (let i = 0; i < vals.length; i++) {
      const prevCum = cum;
      cum += vals[i];
      if (prevCum < 0 && cum >= 0) { paybackRow = dates[i]; break; }
    }
    return { count: vals.length, netCashFlow: Number(net.toFixed(2)), xirr: irr, xnpv: npv, paybackRow };
  }

  const api = {
    escHtml,
    to2D,
    unwrapFlat,
    unwrapNums,
    olsRegression,
    slope,
    intercept,
    rsq,
    forecast,
    normDist,
    normSDist,
    normInv,
    poissonDist,
    binomDist,
    tTest,
    chisqTest,
    zTest,
    mmult,
    mdeterm,
    minverse,
    transpose,
    xnpv,
    xirr,
    tocol,
    torow,
    wraprows,
    wrapcols,
    vstack,
    hstack,
    take,
    drop,
    byrow,
    bycol,
    mapArray,
    scanArray,
    reduceArray,
    encodeUrl,
    cleanText,
    reptText,
    substituteText,
    matchExcelAiIntent,
    aiSummarizeDataset,
    aiFlagOutliers,
    aiAutoPivotSummary,
    aiCleanStandardizeSheet,
    aiNaturalLanguageToFormula,
    aiCashFlowAudit,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.__sdsV6S16Engine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
 * SDS PDF Studio v6 — Sprint S16 (B16 Hardened): Excel Scientific/Array Math & AI Intents UI
 * Zero Layer-1 top-bar bloat: mounts compact AI/Sci button in .s5-ribbon + Ctrl+K
 * ========================================================================= */
(function () {
  'use strict';

  const E = window.__sdsV6S16Engine;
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

  function s5() { return window.__sdsV6S5; }

  function formatMatrixForCell(res) {
    if (!Array.isArray(res)) return res;
    if (res.length === 1 && Array.isArray(res[0]) && res[0].length === 1) return res[0][0];
    return res.map((r) => (Array.isArray(r) ? r.join(', ') : String(r))).join(' | ');
  }

  // Safely handle omitted { type: 'Empty' } AST nodes (#5)
  function optArg(node, ev, fallback) {
    if (!node || node.type === 'Empty') return fallback;
    return ev(node);
  }

  // ---------- 1. Register All S16 Scientific, Matrix, Financial, Array & Text Formulas ----------
  function registerS16Formulas() {
    window.__sdsV6S10Funcs = window.__sdsV6S10Funcs || {};
    const F = window.__sdsV6S10Funcs;

    // OLS Regression
    F.SLOPE = (a, ev) => (a.length < 2 ? '#VALUE!' : E.slope(ev(a[0]), ev(a[1])));
    F.INTERCEPT = (a, ev) => (a.length < 2 ? '#VALUE!' : E.intercept(ev(a[0]), ev(a[1])));
    F.RSQ = (a, ev) => (a.length < 2 ? '#VALUE!' : E.rsq(ev(a[0]), ev(a[1])));
    F.FORECAST = (a, ev) => (a.length < 3 ? '#VALUE!' : E.forecast(ev(a[0]), ev(a[1]), ev(a[2])));
    F['FORECAST.LINEAR'] = F.FORECAST;

    // Probability Distributions
    F['NORM.DIST'] = (a, ev) => (a.length < 4 ? '#VALUE!' : E.normDist(ev(a[0]), ev(a[1]), ev(a[2]), ev(a[3])));
    F.NORMDIST = F['NORM.DIST'];
    F['NORM.S.DIST'] = (a, ev) => (!a.length ? '#VALUE!' : E.normSDist(ev(a[0]), optArg(a[1], ev, true)));
    F.NORMSDIST = F['NORM.S.DIST'];
    F['NORM.INV'] = (a, ev) => (a.length < 3 ? '#VALUE!' : E.normInv(ev(a[0]), ev(a[1]), ev(a[2])));
    F.NORMINV = F['NORM.INV'];
    F['POISSON.DIST'] = (a, ev) => (a.length < 3 ? '#VALUE!' : E.poissonDist(ev(a[0]), ev(a[1]), ev(a[2])));
    F.POISSON = F['POISSON.DIST'];
    F['BINOM.DIST'] = (a, ev) => (a.length < 4 ? '#VALUE!' : E.binomDist(ev(a[0]), ev(a[1]), ev(a[2]), ev(a[3])));
    F.BINOMDIST = F['BINOM.DIST'];

    // Hypothesis Testing
    F['T.TEST'] = (a, ev) => (a.length < 4 ? '#VALUE!' : E.tTest(ev(a[0]), ev(a[1]), ev(a[2]), ev(a[3])));
    F.TTEST = F['T.TEST'];
    F['CHISQ.TEST'] = (a, ev) => (a.length < 2 ? '#VALUE!' : E.chisqTest(ev(a[0]), ev(a[1])));
    F.CHITEST = F['CHISQ.TEST'];
    F['Z.TEST'] = (a, ev) => (a.length < 2 ? '#VALUE!' : E.zTest(ev(a[0]), ev(a[1]), optArg(a[2], ev, undefined)));
    F.ZTEST = F['Z.TEST'];

    // Small Matrix Algebra
    F.MMULT = (a, ev) => (a.length < 2 ? '#VALUE!' : formatMatrixForCell(E.mmult(ev(a[0]), ev(a[1]))));
    F.MDETERM = (a, ev) => (!a.length ? '#VALUE!' : E.mdeterm(ev(a[0])));
    F.MINVERSE = (a, ev) => (!a.length ? '#VALUE!' : formatMatrixForCell(E.minverse(ev(a[0]))));
    F.TRANSPOSE = (a, ev) => (!a.length ? '#VALUE!' : formatMatrixForCell(E.transpose(ev(a[0]))));

    // Cash Flow Finance
    F.XNPV = (a, ev) => (a.length < 3 ? '#VALUE!' : E.xnpv(ev(a[0]), ev(a[1]), ev(a[2])));
    F.XIRR = (a, ev) => (a.length < 2 ? '#VALUE!' : E.xirr(ev(a[0]), ev(a[1]), optArg(a[2], ev, 0.1)));

    // Array Shapers
    F.TOCOL = (a, ev) => (!a.length ? '#VALUE!' : formatMatrixForCell(E.tocol(ev(a[0]), optArg(a[1], ev, 0))));
    F.TOROW = (a, ev) => (!a.length ? '#VALUE!' : formatMatrixForCell(E.torow(ev(a[0]), optArg(a[1], ev, 0))));
    F.WRAPROWS = (a, ev) => (a.length < 2 ? '#VALUE!' : formatMatrixForCell(E.wraprows(ev(a[0]), ev(a[1]), optArg(a[2], ev, '#N/A'))));
    F.WRAPCOLS = (a, ev) => (a.length < 2 ? '#VALUE!' : formatMatrixForCell(E.wrapcols(ev(a[0]), ev(a[1]), optArg(a[2], ev, '#N/A'))));
    F.VSTACK = (a, ev) => (!a.length ? '#VALUE!' : formatMatrixForCell(E.vstack(...a.map((x) => ev(x)))));
    F.HSTACK = (a, ev) => (!a.length ? '#VALUE!' : formatMatrixForCell(E.hstack(...a.map((x) => ev(x)))));
    F.TAKE = (a, ev) => (a.length < 2 ? '#VALUE!' : formatMatrixForCell(E.take(ev(a[0]), ev(a[1]), optArg(a[2], ev, undefined))));
    F.DROP = (a, ev) => (a.length < 2 ? '#VALUE!' : formatMatrixForCell(E.drop(ev(a[0]), ev(a[1]), optArg(a[2], ev, undefined))));

    // Functional Combinators
    F.BYROW = (a, ev) => (a.length < 2 ? '#VALUE!' : formatMatrixForCell(E.byrow(ev(a[0]), ev(a[1]))));
    F.BYCOL = (a, ev) => (a.length < 2 ? '#VALUE!' : formatMatrixForCell(E.bycol(ev(a[0]), ev(a[1]))));
    F.MAP = (a, ev) => (a.length < 2 ? '#VALUE!' : formatMatrixForCell(E.mapArray(ev(a[0]), ev(a[1]))));
    F.SCAN = (a, ev) => (a.length < 3 ? '#VALUE!' : formatMatrixForCell(E.scanArray(ev(a[0]), ev(a[1]), ev(a[2]))));
    F.REDUCE = (a, ev) => (a.length < 3 ? '#VALUE!' : E.reduceArray(ev(a[0]), ev(a[1]), ev(a[2])));

    // Text Utilities (SUBSTITUTE is already canonical in s5 built-in FUNCTIONS — #4)
    F.ENCODEURL = (a, ev) => (!a.length ? '#VALUE!' : E.encodeUrl(ev(a[0])));
    F.CLEAN = (a, ev) => (!a.length ? '#VALUE!' : E.cleanText(ev(a[0])));
    F.REPT = (a, ev) => (a.length < 2 ? '#VALUE!' : E.reptText(ev(a[0]), ev(a[1])));
  }
  registerS16Formulas();

  // ---------- 2. Sheet Read / Write Helpers (s5 string-cell model) ----------
  function readActiveRows() {
    const api = s5();
    const sh = api?.activeSheet();
    if (!sh) return [];
    const st = api.getState();
    const comp = (st && st.computed && st.computed[sh.id]) || {};
    let r2 = -1, c2 = -1;
    Object.keys(sh.cells || {}).forEach((k) => {
      const [r, c] = k.split(',').map(Number);
      if (r > r2) r2 = r;
      if (c > c2) c2 = c;
    });
    if (r2 < 0 || c2 < 0) return [];
    const rows = [];
    for (let r = 0; r <= r2; r++) {
      const row = [];
      for (let c = 0; c <= c2; c++) {
        const k = api.cellKey(r, c);
        const v = comp[k] !== undefined ? comp[k] : (sh.cells[k] ?? '');
        row.push(v);
      }
      rows.push(row);
    }
    return rows;
  }

  function createResultSheet(title, rows) {
    const api = s5();
    const wb = api?.activeWb();
    if (!wb) return;
    api.pushUndoSnapshot();
    const sh = api.makeSheet(title);
    rows.forEach((row, r) => {
      row.forEach((val, c) => {
        if (val !== '' && val != null) sh.cells[api.cellKey(r, c)] = String(val);
      });
    });
    wb.sheets.push(sh);
    wb.activeSheetId = sh.id;
    api.renderWorkbookControls();
    api.recalcAndRender();
    api.scheduleSave();
  }

  // ---------- 3. Modal Host & Excel AI / Scientific Workbench ----------
  function ensureS16Modal() {
    let host = byId('s16ModalHost');
    if (!host) {
      host = document.createElement('div');
      host.id = 's16ModalHost';
      host.className = 's7-modal-backdrop hidden';
      host.setAttribute('role', 'dialog');
      host.setAttribute('aria-modal', 'true');
      host.addEventListener('click', (ev) => { if (ev.target === host) closeS16Modal(); });
      document.body.appendChild(host);
    }
    return host;
  }

  function openS16Modal(title, bodyHtml, onMount) {
    const host = ensureS16Modal();
    host.innerHTML = `
      <div class="s7-modal-card" style="max-width:740px;width:95vw;max-height:88vh;display:flex;flex-direction:column;">
        <div class="s7-modal-hdr">
          <span style="font-weight:700;">${E.escHtml(title)}</span>
          <button id="s16ModalCloseBtn" type="button" class="s7-btn">✕</button>
        </div>
        <div id="s16ModalBody" class="s7-modal-body" style="overflow-y:auto;max-height:76vh;">${bodyHtml}</div>
      </div>`;
    host.classList.remove('hidden');
    byId('s16ModalCloseBtn')?.addEventListener('click', closeS16Modal);
    if (typeof onMount === 'function') onMount(byId('s16ModalBody'));
  }

  function closeS16Modal() {
    const host = byId('s16ModalHost');
    if (host) { host.classList.add('hidden'); host.innerHTML = ''; }
  }

  function openSciAiModal() {
    const api = s5();
    const sh = api?.activeSheet();
    if (!sh) { toast('Open Sheet Studio first.'); return; }

    openS16Modal('Excel Offline AI Intents & Scientific Workbench (S16)', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:12px;">
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#f8fafc;">
          <div style="font-weight:700;margin-bottom:6px;">Offline Excel AI Command (7 Intents)</div>
          <div style="display:flex;gap:6px;">
            <input id="s16AiPrompt" type="text" placeholder='e.g. "summarize dataset", "flag outliers", "slope of B2:B20 on A2:A20", "cash flow XIRR"...' style="flex:1;border:1px solid #cbd5e1;border-radius:6px;padding:6px 8px;">
            <button id="s16AiRunBtn" type="button" class="s7-btn" style="background:#0072B2;color:#fff;font-weight:600;">Run</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
            <button type="button" class="s7-btn s16-chip" data-intent="summarize_dataset">1. Summarize Dataset</button>
            <button type="button" class="s7-btn s16-chip" data-intent="flag_outliers">2. Flag Outliers (IQR)</button>
            <button type="button" class="s7-btn s16-chip" data-intent="ols_regression">3. OLS Regression</button>
            <button type="button" class="s7-btn s16-chip" data-intent="auto_pivot">4. Auto Pivot Summary</button>
            <button type="button" class="s7-btn s16-chip" data-intent="clean_sheet">5. Clean &amp; Standardize</button>
            <button type="button" class="s7-btn s16-chip" data-intent="nl_to_formula">6. NL → Formula</button>
            <button type="button" class="s7-btn s16-chip" data-intent="cashflow_audit">7. Cash-Flow XIRR/XNPV</button>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;border:1px solid #e2e8f0;border-radius:8px;padding:8px;">
          <label>Col X / Cat / Date (0-based): <input id="s16ColA" type="number" value="0" min="0" style="width:48px;border:1px solid #cbd5e1;border-radius:4px;padding:2px 4px;"></label>
          <label>Col Y / Val / Amt (0-based): <input id="s16ColB" type="number" value="1" min="0" style="width:48px;border:1px solid #cbd5e1;border-radius:4px;padding:2px 4px;"></label>
          <label>Discount Rate: <input id="s16RateIn" type="number" value="0.10" step="0.01" style="width:60px;border:1px solid #cbd5e1;border-radius:4px;padding:2px 4px;"></label>
          <label><input id="s16HasHdr" type="checkbox" checked> Has Header</label>
        </div>
        <div id="s16OutBox" style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;min-height:64px;background:#fff;font-family:monospace;font-size:11px;white-space:pre-wrap;">Select an offline AI intent above, or use live formulas: =SLOPE(), =NORM.DIST(), =T.TEST(), =CHISQ.TEST(), =MMULT(), =MINVERSE(), =XIRR(), =VSTACK(), =BYROW()</div>
      </div>
    `, (body) => {
      const outEl = byId('s16OutBox');

      function execIntent(intent) {
        const rows = readActiveRows();
        const colA = Math.max(0, parseInt(byId('s16ColA').value, 10) || 0);
        const colB = Math.max(0, parseInt(byId('s16ColB').value, 10) || 1);
        const hasHdr = !!byId('s16HasHdr').checked;

        if (intent === 'nl_to_formula') {
          const formula = E.aiNaturalLanguageToFormula(byId('s16AiPrompt').value || 'sum A2:A20');
          const st = api.getState();
          outEl.innerHTML = `Suggested Formula: <strong>${E.escHtml(formula)}</strong> <button id="s16InsFormBtn" type="button" class="s7-btn" style="margin-left:8px;">Insert into Active Cell</button>`;
          byId('s16InsFormBtn')?.addEventListener('click', () => {
            if (window.__sdsV6S11?.isCellEditBlocked?.(sh, st.sel.r1, st.sel.c1)) return;
            api.setCellValue(st.sel.r1, st.sel.c1, formula);
            api.recalcAndRender();
            toast(`Inserted ${formula}`);
            closeS16Modal();
          });
          return;
        }

        if (!rows.length) { outEl.textContent = 'Active sheet is empty. Add data first.'; return; }

        if (intent === 'summarize_dataset') {
          const tbl = E.aiSummarizeDataset(rows, hasHdr);
          if (tbl.length <= 1) { outEl.textContent = 'Add at least 1 data row below the header.'; return; }
          createResultSheet(`${sh.name}_Summary`, tbl);
          toast(`Created ${sh.name}_Summary (${tbl.length - 1} columns profiled)`);
          closeS16Modal();
          return;
        }
        if (intent === 'flag_outliers') {
          const tbl = E.aiFlagOutliers(rows, hasHdr);
          createResultSheet(`${sh.name}_Outliers`, tbl);
          toast(`Created ${sh.name}_Outliers`);
          closeS16Modal();
          return;
        }
        if (intent === 'ols_regression') {
          const start = hasHdr ? 1 : 0;
          const xs = rows.slice(start).map((r) => r[colA]);
          const ys = rows.slice(start).map((r) => r[colB]);
          const reg = E.olsRegression(ys, xs);
          if (reg.error) { outEl.textContent = `OLS Error: ${reg.error} (need >=2 numeric X/Y pairs in cols ${colA} & ${colB})`; return; }
          const rsqStr = typeof reg.rsq === 'number' ? reg.rsq.toFixed(6) : reg.rsq;
          const rStr = typeof reg.r === 'number' ? reg.r.toFixed(6) : reg.r;
          outEl.textContent = `OLS Linear Regression (n = ${reg.n}):\n  Equation : y = ${reg.slope.toFixed(6)} * x + ${reg.intercept.toFixed(6)}\n  Slope    : ${reg.slope.toFixed(6)}\n  Intercept: ${reg.intercept.toFixed(6)}\n  R²       : ${rsqStr}\n  Pearson r: ${rStr}`;
          return;
        }
        if (intent === 'auto_pivot') {
          const tbl = E.aiAutoPivotSummary(rows, colA, colB, hasHdr);
          createResultSheet(`${sh.name}_Pivot`, tbl);
          toast(`Created ${sh.name}_Pivot (${tbl.length - 1} groups)`);
          closeS16Modal();
          return;
        }
        if (intent === 'clean_sheet') {
          const tbl = E.aiCleanStandardizeSheet(rows, hasHdr);
          createResultSheet(`${sh.name}_Clean`, tbl);
          toast(`Created ${sh.name}_Clean (${tbl.length} rows)`);
          closeS16Modal();
          return;
        }
        if (intent === 'cashflow_audit') {
          const rate = parseFloat(byId('s16RateIn').value);
          const cf = E.aiCashFlowAudit(rows, colA, colB, Number.isFinite(rate) ? rate : 0.1, hasHdr);
          if (cf.error) { outEl.textContent = cf.error; return; }
          const irrPct = typeof cf.xirr === 'number' ? `${(cf.xirr * 100).toFixed(2)}%` : cf.xirr;
          outEl.textContent = `Cash-Flow Audit (${cf.count} entries):\n  Net Cash Flow : ${cf.netCashFlow}\n  Annualized XIRR: ${irrPct}\n  XNPV (@${((Number.isFinite(rate) ? rate : 0.1) * 100).toFixed(1)}%) : ${cf.xnpv}\n  Payback Date  : ${cf.paybackRow}`;
        }
      }

      byId('s16AiRunBtn')?.addEventListener('click', () => {
        const intent = E.matchExcelAiIntent(byId('s16AiPrompt').value) || 'nl_to_formula';
        execIntent(intent);
      });
      body.querySelectorAll('.s16-chip').forEach((btn) => {
        btn.addEventListener('click', () => execIntent(btn.dataset.intent));
      });
    });
  }

  // ---------- 4. Mount Compact Button in .s5-ribbon + Ctrl+K Commands ----------
  function mountS16Button() {
    const ribbon = document.querySelector('#s5SheetWorkspace .s5-ribbon');
    if (!ribbon || byId('s16SciAiBtn')) return;
    const b = document.createElement('button');
    b.id = 's16SciAiBtn';
    b.type = 'button';
    b.className = 's5-btn';
    b.textContent = 'AI/Sci';
    b.title = 'Excel Offline AI Intents, OLS Regression, Distributions, Matrix & XIRR';
    b.addEventListener('click', openSciAiModal);
    ribbon.appendChild(b);
  }

  window.__sdsExtraCommands = (window.__sdsExtraCommands || []).concat([
    { label: 'Sheet Studio: Open Excel Offline AI & Scientific Workbench (OLS, XIRR, Outliers)', run: () => { window.__sdsV6S3?.setWorkspaceMode('sheet'); openSciAiModal(); } },
  ]);

  window.__sdsV6S16 = {
    version: 'v6.0-S16-B16',
    engine: E,
    openSciAiModal,
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountS16Button);
  else mountS16Button();
})();
;

/* --- [block 33] id="sdsV72SheetProScript" --- */
;
(function (global) {
  'use strict';

  // =========================================================================
  // SDS PDF Studio v7.0 — Sprint V7-2: 100K Virtualized Sheets, Pivot & Pipeline
  // Pure JS, zero eval/Function, 100% Node V8 + Browser testable
  // =========================================================================

  function cleanFloat(n) {
    if (typeof n !== 'number' || !isFinite(n)) return n;
    if (Object.is(n, -0) || n === 0) return 0;
    return Number(n.toPrecision(12));
  }

  // --- 1. 100,000-Row Compact Store & Virtualized Viewport Math (2.1, 2.2) ---
  function createVirtualSheetStore(headers, rows) {
    var cols = Array.isArray(headers) ? headers.slice() : [];
    var data = Array.isArray(rows) ? rows : [];
    return {
      headers: cols,
      rowCount: function () { return data.length; },
      colCount: function () { return cols.length; },
      getRow: function (idx) { return data[idx] || null; },
      setRows: function (nextRows) { data = Array.isArray(nextRows) ? nextRows : []; },
      getAllRows: function () { return data; },
      getWindow: function (scrollTop, viewportHeight, rowHeight, overscan) {
        var total = data.length;
        var rh = Math.max(20, Number(rowHeight) || 28);
        var vh = Math.max(rh, Number(viewportHeight) || 600);
        var os = Math.max(0, Number(overscan != null ? overscan : 10));
        var st = Math.max(0, Number(scrollTop) || 0);
        var firstVisible = Math.floor(st / rh);
        var visibleCount = Math.ceil(vh / rh);
        var startRow = Math.max(0, firstVisible - os);
        var endRow = Math.min(total, firstVisible + visibleCount + os);
        return {
          totalRows: total,
          startRow: startRow,
          endRow: endRow,
          renderedCount: Math.max(0, endRow - startRow),
          topSpacerPx: startRow * rh,
          bottomSpacerPx: Math.max(0, (total - endRow) * rh),
          totalHeightPx: total * rh,
          rows: data.slice(startRow, endRow)
        };
      }
    };
  }

  // --- 2. O(V+E) Topological Dependency Graph & Circular Reference Detector (2.3, 2.16) ---
  function extractCellRefs(formulaStr) {
    var refs = [];
    var seen = Object.create(null);
    var s = String(formulaStr || '');
    var re = /\b([A-Z]{1,3}\d{1,6})\b/g;
    var m;
    while ((m = re.exec(s)) !== null) {
      var ref = m[1];
      if (!seen[ref]) { seen[ref] = true; refs.push(ref); }
    }
    return refs;
  }

  function buildDependencyOrder(formulaMap) {
    var nodes = Object.keys(formulaMap || {});
    var deps = Object.create(null);
    var rev = Object.create(null);
    var inDegree = Object.create(null);
    var nodeSet = Object.create(null);

    for (var i = 0; i < nodes.length; i++) {
      nodeSet[nodes[i]] = true;
      inDegree[nodes[i]] = 0;
      rev[nodes[i]] = [];
    }

    for (var j = 0; j < nodes.length; j++) {
      var cell = nodes[j];
      var refs = extractCellRefs(formulaMap[cell]);
      deps[cell] = [];
      for (var k = 0; k < refs.length; k++) {
        var r = refs[k];
        if (nodeSet[r]) {
          deps[cell].push(r);
          rev[r].push(cell);
          inDegree[cell]++;
        }
      }
    }

    var queue = [];
    for (var q = 0; q < nodes.length; q++) {
      if (inDegree[nodes[q]] === 0) queue.push(nodes[q]);
    }

    var order = [];
    var head = 0;
    while (head < queue.length) {
      var cur = queue[head++];
      order.push(cur);
      var dependents = rev[cur];
      for (var d = 0; d < dependents.length; d++) {
        var nxt = dependents[d];
        inDegree[nxt]--;
        if (inDegree[nxt] === 0) queue.push(nxt);
      }
    }

    var cyclic = [];
    for (var c = 0; c < nodes.length; c++) {
      if (inDegree[nodes[c]] > 0) cyclic.push(nodes[c]);
    }

    return { order: order, cyclic: cyclic, hasCycles: cyclic.length > 0 };
  }

  // --- 3. Chunked Non-Blocking Formula Recalculator with Cancel Support (2.3, 2.10) ---
  async function recalcFormulaBatchChunked(order, evalFn, opts) {
    var list = Array.isArray(order) ? order : [];
    var chunkSize = (opts && opts.chunkSize) || 500;
    var signal = opts && opts.signal;
    var results = Object.create(null);
    var evaluated = 0;

    for (var i = 0; i < list.length; i += chunkSize) {
      if (signal && signal.aborted) {
        return { cancelled: true, evaluated: evaluated, results: results };
      }
      var end = Math.min(list.length, i + chunkSize);
      for (var j = i; j < end; j++) {
        var key = list[j];
        results[key] = evalFn(key, results);
        evaluated++;
      }
      if (end < list.length) {
        await new Promise(function (resolve) { setTimeout(resolve, 0); });
      }
    }
    return { cancelled: false, evaluated: evaluated, results: results };
  }

  // --- 4. 3-Click Visual Pivot Table Engine + Plain-English Explainer (2.4, 2.6, 2.17, 2.18) ---
  function aggregateNums(arr, agg) {
    if (!arr || arr.length === 0) return 0;
    var mode = String(agg || 'SUM').toUpperCase();
    if (mode === 'COUNT') return arr.length;
    var sum = 0, min = Infinity, max = -Infinity, valid = 0;
    for (var i = 0; i < arr.length; i++) {
      var v = arr[i];
      if (typeof v === 'number' && isFinite(v)) {
        sum += v;
        if (v < min) min = v;
        if (v > max) max = v;
        valid++;
      }
    }
    if (valid === 0) return 0;
    if (mode === 'AVERAGE' || mode === 'AVG') return cleanFloat(sum / valid);
    if (mode === 'MIN') return cleanFloat(min);
    if (mode === 'MAX') return cleanFloat(max);
    return cleanFloat(sum);
  }

  function buildPivotTable(headers, rows, config) {
    var hdrs = Array.isArray(headers) ? headers : [];
    var data = Array.isArray(rows) ? rows : [];
    var cfg = config || {};
    var rowColIdx = typeof cfg.rowField === 'number' ? cfg.rowField : hdrs.indexOf(cfg.rowField);
    var valColIdx = typeof cfg.valueField === 'number' ? cfg.valueField : hdrs.indexOf(cfg.valueField);
    var colFieldIdx = cfg.colField != null ? (typeof cfg.colField === 'number' ? cfg.colField : hdrs.indexOf(cfg.colField)) : -1;
    var agg = String(cfg.agg || 'SUM').toUpperCase();

    if (rowColIdx < 0 || data.length === 0) {
      return { headers: [cfg.rowField || 'Group', agg], rows: [], grandTotal: 0, summary: 'No rows available to summarize.' };
    }

    var buckets = new Map();
    var colKeysSet = new Set();
    var allVals = [];

    for (var i = 0; i < data.length; i++) {
      var r = data[i];
      if (!r) continue;
      var rawKey = r[rowColIdx];
      var rKey = (rawKey == null || String(rawKey).trim() === '') ? '(Blank)' : String(rawKey).trim();
      var rawVal = valColIdx >= 0 ? r[valColIdx] : 1;
      var isBlank = rawVal === null || rawVal === undefined || String(rawVal).trim() === '';
      var numVal = typeof rawVal === 'number' ? rawVal : parseFloat(String(rawVal == null ? '' : rawVal).replace(/[$,₹,\s]/g, ''));
      if (!isFinite(numVal)) numVal = (agg === 'COUNT' && !isBlank) ? 1 : NaN;

      if (!buckets.has(rKey)) buckets.set(rKey, { all: [], byCol: new Map() });
      var b = buckets.get(rKey);
      if (isFinite(numVal)) {
        b.all.push(numVal);
        allVals.push(numVal);
      } else if (agg === 'COUNT' && !isBlank) {
        b.all.push(1);
        allVals.push(1);
      }

      if (colFieldIdx >= 0) {
        var rawCk = r[colFieldIdx];
        var cKey = (rawCk == null || String(rawCk).trim() === '') ? '(Blank)' : String(rawCk).trim();
        colKeysSet.add(cKey);
        if (!b.byCol.has(cKey)) b.byCol.set(cKey, []);
        if (isFinite(numVal)) b.byCol.get(cKey).push(numVal);
      }
    }

    var grandTotal = aggregateNums(allVals, agg === 'PCT' ? 'SUM' : agg);
    var colKeys = Array.from(colKeysSet).sort();
    var outHeaders = [hdrs[rowColIdx] || 'Group'];
    if (colFieldIdx >= 0) {
      for (var ck = 0; ck < colKeys.length; ck++) outHeaders.push(colKeys[ck]);
      outHeaders.push('Total');
    } else {
      outHeaders.push(agg === 'PCT' ? '% of Total' : (agg + ' of ' + (hdrs[valColIdx] || 'Value')));
      if (agg === 'SUM') outHeaders.push('% of Total');
    }

    var outRows = [];
    buckets.forEach(function (b, rKey) {
      var rowOut = [rKey];
      if (colFieldIdx >= 0) {
        for (var c = 0; c < colKeys.length; c++) {
          rowOut.push(aggregateNums(b.byCol.get(colKeys[c]) || [], agg === 'PCT' ? 'SUM' : agg));
        }
        rowOut.push(aggregateNums(b.all, agg === 'PCT' ? 'SUM' : agg));
      } else {
        var val = aggregateNums(b.all, agg === 'PCT' ? 'SUM' : agg);
        if (agg === 'PCT') {
          var pct = grandTotal ? cleanFloat((val / grandTotal) * 100) : 0;
          rowOut.push(pct + '%');
        } else {
          rowOut.push(val);
          if (agg === 'SUM') {
            var p = grandTotal ? cleanFloat((val / grandTotal) * 100) : 0;
            rowOut.push(p + '%');
          }
        }
      }
      outRows.push(rowOut);
    });

    // Sort descending by primary total value
    var sortCol = colFieldIdx >= 0 ? outHeaders.length - 1 : 1;
    outRows.sort(function (a, b) {
      var av = parseFloat(a[sortCol]) || 0;
      var bv = parseFloat(b[sortCol]) || 0;
      return bv - av;
    });

    var result = {
      headers: outHeaders,
      rows: outRows,
      grandTotal: grandTotal,
      groupCount: outRows.length
    };
    result.summary = explainPivotResult(result, sortCol);
    return result;
  }

  function explainPivotResult(pivot, valColIdx) {
    if (!pivot || !pivot.rows || pivot.rows.length === 0) return 'No data rows to summarize.';
    var idx = typeof valColIdx === 'number' ? valColIdx : 1;
    var top = pivot.rows[0];
    var low = pivot.rows[pivot.rows.length - 1];
    var topVal = parseFloat(top[idx]) || 0;
    var lowVal = parseFloat(low[idx]) || 0;
    var share = pivot.grandTotal ? Math.round((topVal / pivot.grandTotal) * 1000) / 10 : 0;
    if (pivot.rows.length === 1) {
      return 'Single group "' + top[0] + '" totals ' + topVal + '.';
    }
    return 'Top group is "' + top[0] + '" (' + topVal + (share ? ', ' + share + '% of total' : '') + '); lowest is "' + low[0] + '" (' + lowVal + ') across ' + pivot.rows.length + ' groups.';
  }

  // --- 5. Power-Query-Lite Reversible Data Pipeline (2.5, 2.19) ---
  function runDataPipeline(headers, rawRows, steps) {
    var curHeaders = Array.isArray(headers) ? headers.slice() : [];
    // Shallow copy rows so original rawRows is NEVER mutated
    var curRows = Array.isArray(rawRows) ? rawRows.map(function (r) { return Array.isArray(r) ? r.slice() : []; }) : [];
    var activeSteps = Array.isArray(steps) ? steps : [];
    var stepStats = [];

    function colIdxOf(col) {
      if (typeof col === 'number') return col;
      return curHeaders.indexOf(col);
    }

    for (var s = 0; s < activeSteps.length; s++) {
      var st = activeSteps[s];
      if (!st || st.disabled) continue;
      var t0 = Date.now();
      var beforeCount = curRows.length;
      var op = String(st.op || '').toLowerCase();

      if (op === 'trim') {
        for (var i = 0; i < curRows.length; i++) {
          var row = curRows[i];
          for (var c = 0; c < row.length; c++) {
            if (typeof row[c] === 'string') row[c] = row[c].trim();
          }
        }
      } else if (op === 'dedupe') {
        var keyCols = Array.isArray(st.cols) && st.cols.length ? st.cols.map(colIdxOf) : null;
        var seen = new Set();
        var next = [];
        for (var di = 0; di < curRows.length; di++) {
          var dr = curRows[di];
          var sig = keyCols
            ? keyCols.map(function (ci) { return String(dr[ci] == null ? '' : dr[ci]); }).join('\u0001')
            : dr.map(function (v) { return String(v == null ? '' : v); }).join('\u0001');
          if (!seen.has(sig)) {
            seen.add(sig);
            next.push(dr);
          }
        }
        curRows = next;
      } else if (op === 'filter') {
        var fc = colIdxOf(st.col);
        var mode = String(st.mode || 'eq').toLowerCase();
        var cmpVal = st.value;
        if (fc >= 0) {
          curRows = curRows.filter(function (r) {
            var v = r[fc];
            if (mode === 'not_empty') return v != null && String(v).trim() !== '';
            if (mode === 'eq') return String(v == null ? '' : v).toLowerCase() === String(cmpVal == null ? '' : cmpVal).toLowerCase();
            if (mode === 'neq') return String(v == null ? '' : v).toLowerCase() !== String(cmpVal == null ? '' : cmpVal).toLowerCase();
            if (mode === 'contains') return String(v == null ? '' : v).toLowerCase().indexOf(String(cmpVal || '').toLowerCase()) !== -1;
            var nv = parseFloat(v), cv = parseFloat(cmpVal);
            if (mode === 'gt') return isFinite(nv) && isFinite(cv) && nv > cv;
            if (mode === 'gte') return isFinite(nv) && isFinite(cv) && nv >= cv;
            if (mode === 'lt') return isFinite(nv) && isFinite(cv) && nv < cv;
            if (mode === 'lte') return isFinite(nv) && isFinite(cv) && nv <= cv;
            return true;
          });
        }
      } else if (op === 'split') {
        var sc = colIdxOf(st.col);
        var delim = st.delimiter != null ? String(st.delimiter) : ' ';
        if (sc >= 0) {
          var baseName = curHeaders[sc] || ('Col_' + (sc + 1));
          curHeaders.splice(sc + 1, 0, baseName + '_Part2');
          for (var si = 0; si < curRows.length; si++) {
            var parts = String(curRows[si][sc] == null ? '' : curRows[si][sc]).split(delim);
            curRows[si][sc] = parts[0] || '';
            curRows[si].splice(sc + 1, 0, parts.slice(1).join(delim));
          }
        }
      } else if (op === 'sort') {
        var sortC = colIdxOf(st.col);
        var desc = !!st.desc;
        if (sortC >= 0) {
          curRows.sort(function (a, b) {
            var av = a[sortC], bv = b[sortC];
            var an = typeof av === 'number' ? av : parseFloat(av);
            var bn = typeof bv === 'number' ? bv : parseFloat(bv);
            var cmp;
            if (isFinite(an) && isFinite(bn)) cmp = an - bn;
            else cmp = String(av == null ? '' : av).localeCompare(String(bv == null ? '' : bv));
            return desc ? -cmp : cmp;
          });
        }
      }

      stepStats.push({
        stepIndex: s,
        op: op,
        beforeRows: beforeCount,
        afterRows: curRows.length,
        ms: Date.now() - t0
      });
    }

    return { headers: curHeaders, rows: curRows, stepStats: stepStats };
  }

  // --- 6. Column Type Auto-Detector (2.14) ---
  function detectColumnTypes(headers, rows) {
    var hdrs = Array.isArray(headers) ? headers : [];
    var data = Array.isArray(rows) ? rows : [];
    var sampleLen = Math.min(data.length, 200);
    var out = [];
    for (var c = 0; c < hdrs.length; c++) {
      var num = 0, curr = 0, date = 0, nonEmpty = 0;
      for (var r = 0; r < sampleLen; r++) {
        var v = data[r] && data[r][c];
        if (v == null || String(v).trim() === '') continue;
        nonEmpty++;
        var s = String(v).trim();
        if (/^[$₹€£]\s*-?\d|%\s*$/.test(s)) curr++;
        else if (/^-?\d+(?:\.\d+)?$/.test(s)) num++;
        else if (/^\d{4}-\d{2}-\d{2}/.test(s) || /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(s)) date++;
      }
      var kind = 'text';
      if (nonEmpty > 0) {
        if (curr / nonEmpty >= 0.7) kind = 'currency';
        else if (num / nonEmpty >= 0.7) kind = 'number';
        else if (date / nonEmpty >= 0.7) kind = 'date';
      }
      out.push({ header: hdrs[c], type: kind });
    }
    return out;
  }

  var api = {
    version: '7.2.0',
    cleanFloat: cleanFloat,
    createVirtualSheetStore: createVirtualSheetStore,
    extractCellRefs: extractCellRefs,
    buildDependencyOrder: buildDependencyOrder,
    recalcFormulaBatchChunked: recalcFormulaBatchChunked,
    buildPivotTable: buildPivotTable,
    explainPivotResult: explainPivotResult,
    runDataPipeline: runDataPipeline,
    detectColumnTypes: detectColumnTypes
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.__sdsV72 = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.__sdsV72) return;
  var V72 = window.__sdsV72;

  // Compact human-first Pivot & Data Pipeline modal (100dvh safe + 16px iPadOS/Android inputs)
  function ensureV72SheetModal() {
    if (document.getElementById('v72PivotModal')) return document.getElementById('v72PivotModal');
    var modal = document.createElement('div');
    modal.id = 'v72PivotModal';
    modal.className = 'hidden fixed inset-0 flex items-center justify-center p-3';
    modal.style.cssText = 'z-index:99990;background:rgba(15,23,42,0.55);height:100dvh;';
    modal.innerHTML =
      '<div style="background:#fff;color:#0f172a;border-radius:14px;max-width:560px;width:100%;max-height:86dvh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.3);font-family:Inter,sans-serif;">' +
      '<div style="padding:12px 16px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;">' +
      '<div style="font-weight:700;font-size:14px;">Pivot Table &amp; Data Pipeline (100K Ready)</div>' +
      '<button type="button" id="v72PivotCloseBtn" style="border:none;background:transparent;font-size:18px;cursor:pointer;padding:2px 8px;">&times;</button>' +
      '</div>' +
      '<div style="padding:14px 16px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch;">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
      '<label style="font-size:12px;font-weight:600;">Group By (Row)<input id="v72PivotRowCol" type="text" placeholder="e.g. Category" style="width:100%;margin-top:4px;padding:7px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:16px;" /></label>' +
      '<label style="font-size:12px;font-weight:600;">Summarize (Value)<input id="v72PivotValCol" type="text" placeholder="e.g. Amount" style="width:100%;margin-top:4px;padding:7px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:16px;" /></label>' +
      '</div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
      '<select id="v72PivotAgg" style="padding:7px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:16px;background:#fff;">' +
      '<option value="SUM">SUM</option><option value="AVERAGE">AVERAGE</option><option value="COUNT">COUNT</option><option value="MIN">MIN</option><option value="MAX">MAX</option><option value="PCT">% of Total</option>' +
      '</select>' +
      '<button type="button" id="v72RunPivotBtn" style="padding:8px 14px;border:none;border-radius:8px;background:#0072B2;color:#fff;font-weight:600;font-size:13px;cursor:pointer;">Build Pivot Preview</button>' +
      '</div>' +
      '<div id="v72PivotTakeaway" style="font-size:12px;font-weight:600;color:#047857;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;padding:8px 10px;display:none;"></div>' +
      '<div id="v72PivotTableOut" style="font-size:12px;overflow:auto;max-height:34dvh;border:1px solid #e2e8f0;border-radius:8px;"></div>' +
      '</div></div>';
    document.body.appendChild(modal);

    document.getElementById('v72PivotCloseBtn').addEventListener('click', function () {
      modal.classList.add('hidden');
    });
    modal.addEventListener('click', function (e) {
      if (e.target === modal) modal.classList.add('hidden');
    });

    document.getElementById('v72RunPivotBtn').addEventListener('click', function () {
      var headers = [];
      var rows = [];
      try {
        if (window.__sdsV6S5 && typeof window.__sdsV6S5.getActiveMatrix === 'function') {
          var mat = window.__sdsV6S5.getActiveMatrix();
          if (Array.isArray(mat) && mat.length > 1) {
            headers = mat[0];
            rows = mat.slice(1);
          }
        }
      } catch (_) {}
      var rowField = (document.getElementById('v72PivotRowCol').value || '').trim() || (headers[0] || 0);
      var valField = (document.getElementById('v72PivotValCol').value || '').trim() || (headers[1] || 1);
      var agg = document.getElementById('v72PivotAgg').value || 'SUM';
      var res = V72.buildPivotTable(headers, rows, { rowField: rowField, valueField: valField, agg: agg });
      var tk = document.getElementById('v72PivotTakeaway');
      tk.textContent = res.summary;
      tk.style.display = 'block';
      var out = document.getElementById('v72PivotTableOut');
      if (!res.rows.length) {
        out.innerHTML = '<div style="padding:10px;color:#64748b;">Load a Sheet with at least 2 rows to build a live Pivot Table.</div>';
        return;
      }
      var esc = (window.__sdsR4 && window.__sdsR4.escapeHtmlStrict) || function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); };
      var html = '<table style="width:100%;border-collapse:collapse;"><thead><tr>' +
        res.headers.map(function (h) { return '<th style="text-align:left;padding:6px 8px;background:#f8fafc;border-bottom:1px solid #e2e8f0;">' + esc(h) + '</th>'; }).join('') +
        '</tr></thead><tbody>' +
        res.rows.slice(0, 50).map(function (r) {
          return '<tr>' + r.map(function (c) { return '<td style="padding:5px 8px;border-bottom:1px solid #f1f5f9;">' + esc(c) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table>';
      out.innerHTML = html;
    });

    return modal;
  }

  function initV72SheetUi() {
    var statusAgg = document.getElementById('s5StatusAgg');
    if (statusAgg && !document.getElementById('v72OpenPivotBtn')) {
      var btn = document.createElement('button');
      btn.id = 'v72OpenPivotBtn';
      btn.type = 'button';
      btn.textContent = 'Pivot & Pipeline';
      btn.style.cssText = 'margin-left:8px;padding:2px 9px;border-radius:6px;border:1px solid #0284c7;background:rgba(2,132,199,0.08);color:#0369a1;font-size:11px;font-weight:700;cursor:pointer;';
      btn.addEventListener('click', function () {
        var m = ensureV72SheetModal();
        m.classList.remove('hidden');
      });
      statusAgg.appendChild(btn);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initV72SheetUi, { once: true });
  } else {
    initV72SheetUi();
  }
})();
;

/* --- [block 42] id="sdsV83SheetsAnalyticsScript" --- */
;
(function () {
  'use strict';

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerp(a, b, t) {
    return Math.round(a + (b - a) * t);
  }

  function hexToRgb(hex) {
    var h = String(hex || '#ffffff').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return [255, 255, 255];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(function (c) {
      return clamp(c, 0, 255).toString(16).padStart(2, '0');
    }).join('');
  }

  function interpolateColor(c1, c2, t) {
    var a = hexToRgb(c1);
    var b = hexToRgb(c2);
    var k = clamp(t, 0, 1);
    return rgbToHex(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
  }

  function toNum(v) {
    if (typeof v === 'number') return isFinite(v) ? v : NaN;
    if (v === null || v === undefined) return NaN;
    var s = String(v).trim().replace(/,/g, '');
    if (!s) return NaN;
    var n = Number(s);
    return isFinite(n) ? n : NaN;
  }

  // 3.1 & 3.2: Conditional Formatting Engine (non-mutating)
  function createConditionalFormatEngine() {
    var rules = [];

    function addRule(rule) {
      var r = Object.assign({
        id: 'cf_' + (rules.length + 1),
        priority: rules.length + 1,
        type: 'gt',
        value: 0,
        value2: 0,
        bg: '#dcfce7',
        color: '#166534',
        minColor: '#fee2e2',
        midColor: '#fef9c3',
        maxColor: '#dcfce7',
        barColor: '#3b82f6'
      }, rule || {});
      rules.push(r);
      rules.sort(function (a, b) { return a.priority - b.priority; });
      return r;
    }

    function clearRules() {
      rules.length = 0;
    }

    function getRules() {
      return rules.slice();
    }

    function evaluateSeries(values) {
      var nums = values.map(toNum).filter(function (n) { return !isNaN(n); });
      var minVal = nums.length ? Math.min.apply(null, nums) : 0;
      var maxVal = nums.length ? Math.max.apply(null, nums) : 0;
      var span = maxVal - minVal;

      var freq = Object.create(null);
      for (var i = 0; i < values.length; i++) {
        var key = String(values[i] === null || values[i] === undefined ? '' : values[i]).trim();
        if (key !== '') freq[key] = (freq[key] || 0) + 1;
      }

      return values.map(function (raw) {
        var num = toNum(raw);
        var str = String(raw === null || raw === undefined ? '' : raw);
        var style = { bg: '', color: '', barPct: 0, barColor: '', matchedRules: [] };

        for (var rIdx = 0; rIdx < rules.length; rIdx++) {
          var rule = rules[rIdx];
          var matched = false;

          if (rule.type === 'colorScale' && !isNaN(num)) {
            var t = span > 0 ? (num - minVal) / span : 0.5;
            var csBg = rule.midColor
              ? (t <= 0.5 ? interpolateColor(rule.minColor, rule.midColor, t * 2) : interpolateColor(rule.midColor, rule.maxColor, (t - 0.5) * 2))
              : interpolateColor(rule.minColor, rule.maxColor, t);
            if (!style.bg) style.bg = csBg;
            matched = true;
          } else if (rule.type === 'dataBar' && !isNaN(num)) {
            var pct = span > 0 ? Math.round(((num - minVal) / span) * 100) : (num > 0 ? 100 : 0);
            if (!style.barColor) { style.barPct = clamp(pct, 0, 100); style.barColor = rule.barColor || '#3b82f6'; }
            matched = true;
          } else if (rule.type === 'gt' && !isNaN(num) && num > toNum(rule.value)) {
            if (!style.bg) style.bg = rule.bg; if (!style.color) style.color = rule.color; matched = true;
          } else if (rule.type === 'lt' && !isNaN(num) && num < toNum(rule.value)) {
            if (!style.bg) style.bg = rule.bg; if (!style.color) style.color = rule.color; matched = true;
          } else if (rule.type === 'between' && !isNaN(num) && num >= toNum(rule.value) && num <= toNum(rule.value2)) {
            if (!style.bg) style.bg = rule.bg; if (!style.color) style.color = rule.color; matched = true;
          } else if (rule.type === 'eq' && str.trim() === String(rule.value).trim()) {
            if (!style.bg) style.bg = rule.bg; if (!style.color) style.color = rule.color; matched = true;
          } else if (rule.type === 'contains' && str.toLowerCase().indexOf(String(rule.value || '').toLowerCase()) !== -1) {
            if (!style.bg) style.bg = rule.bg; if (!style.color) style.color = rule.color; matched = true;
          } else if (rule.type === 'duplicate' && str.trim() !== '' && (freq[str.trim()] || 0) > 1) {
            if (!style.bg) style.bg = rule.bg; if (!style.color) style.color = rule.color; matched = true;
          }

          if (matched) style.matchedRules.push(rule.id);
        }
        return style;
      });
    }

    return { addRule: addRule, clearRules: clearRules, getRules: getRules, evaluateSeries: evaluateSeries };
  }

  // 3.3 & 3.4: Data Validation Engine
  function createDataValidationEngine() {
    var rulesByRef = Object.create(null);

    function setRule(ref, rule) {
      var key = String(ref || '').toUpperCase().trim();
      if (!key) return null;
      rulesByRef[key] = Object.assign({
        type: 'list',
        items: [],
        min: -Infinity,
        max: Infinity,
        minDate: '',
        maxDate: '',
        minLen: 0,
        maxLen: Infinity,
        allowBlank: true,
        message: 'Invalid cell value'
      }, rule || {});
      return rulesByRef[key];
    }

    function removeRule(ref) {
      delete rulesByRef[String(ref || '').toUpperCase().trim()];
    }

    function getRule(ref) {
      return rulesByRef[String(ref || '').toUpperCase().trim()] || null;
    }

    function validateCell(ref, value) {
      var rule = getRule(ref);
      if (!rule) return { valid: true, message: '' };
      var str = value === null || value === undefined ? '' : String(value).trim();
      if (str === '') {
        return rule.allowBlank ? { valid: true, message: '' } : { valid: false, message: rule.message || 'Value required' };
      }

      if (rule.type === 'list') {
        var ok = Array.isArray(rule.items) && rule.items.map(String).indexOf(str) !== -1;
        return ok ? { valid: true, message: '' } : { valid: false, message: rule.message || ('Must be one of: ' + rule.items.join(', ')) };
      }
      if (rule.type === 'numberRange') {
        var n = toNum(str);
        var okNum = !isNaN(n) && n >= Number(rule.min) && n <= Number(rule.max);
        return okNum ? { valid: true, message: '' } : { valid: false, message: rule.message || ('Number must be between ' + rule.min + ' and ' + rule.max) };
      }
      if (rule.type === 'dateRange') {
        var t = Date.parse(str);
        var lo = rule.minDate ? Date.parse(rule.minDate) : -Infinity;
        var hi = rule.maxDate ? Date.parse(rule.maxDate) : Infinity;
        var okDate = !isNaN(t) && t >= lo && t <= hi;
        return okDate ? { valid: true, message: '' } : { valid: false, message: rule.message || ('Date out of range (' + rule.minDate + ' to ' + rule.maxDate + ')') };
      }
      if (rule.type === 'textLength') {
        var len = str.length;
        var okLen = len >= Number(rule.minLen || 0) && len <= Number(rule.maxLen === undefined ? Infinity : rule.maxLen);
        return okLen ? { valid: true, message: '' } : { valid: false, message: rule.message || ('Text length must be ' + rule.minLen + '-' + rule.maxLen) };
      }
      return { valid: true, message: '' };
    }

    function auditGrid(cellMap) {
      var invalidCells = [];
      var keys = Object.keys(rulesByRef);
      for (var i = 0; i < keys.length; i++) {
        var ref = keys[i];
        var val = cellMap && Object.prototype.hasOwnProperty.call(cellMap, ref) ? cellMap[ref] : '';
        var res = validateCell(ref, val);
        if (!res.valid) invalidCells.push({ ref: ref, value: val, message: res.message });
      }
      return { valid: invalidCells.length === 0, invalidCells: invalidCells };
    }

    return { setRule: setRule, removeRule: removeRule, getRule: getRule, validateCell: validateCell, auditGrid: auditGrid };
  }

  // 3.5: Goal Seek Numerical Solver (secant + bisection safeguard, capped iterations)
  function goalSeek(opts) {
    var target = Number(opts && opts.target !== undefined ? opts.target : 0);
    var evalFn = opts && opts.evalFn;
    if (typeof evalFn !== 'function') {
      return { converged: false, x: NaN, fx: NaN, error: Infinity, iterations: 0 };
    }
    var tol = Number((opts && opts.tol) || 1e-7);
    var maxIter = Math.min(Math.max(1, Number(opts.maxIter || 80)), 250);
    var x0 = Number(opts.initialGuess !== undefined ? opts.initialGuess : 1);
    var x1 = x0 === 0 ? 1 : x0 * 1.05 + 0.1;

    var f = function (x) { return Number(evalFn(x)) - target; };
    var f0 = f(x0);
    if (isFinite(f0) && Math.abs(f0) <= tol) {
      return { converged: true, x: x0, fx: f0 + target, error: Math.abs(f0), iterations: 0 };
    }
    var f1 = f(x1);
    var bestX = Math.abs(f1) < Math.abs(f0) ? x1 : x0;
    var bestF = Math.abs(f1) < Math.abs(f0) ? f1 : f0;

    var lo = opts.minBound !== undefined ? Number(opts.minBound) : -1e9;
    var hi = opts.maxBound !== undefined ? Number(opts.maxBound) : 1e9;

    for (var iter = 1; iter <= maxIter; iter++) {
      if (isFinite(f1) && Math.abs(f1) <= tol) {
        return { converged: true, x: x1, fx: f1 + target, error: Math.abs(f1), iterations: iter };
      }
      var denom = f1 - f0;
      var xNext;
      if (Math.abs(denom) > 1e-14 && isFinite(denom)) {
        xNext = x1 - f1 * (x1 - x0) / denom;
      } else {
        xNext = (x0 + x1) * 0.5 + 0.5;
      }
      xNext = clamp(xNext, lo, hi);
      var fNext = f(xNext);
      if (!isFinite(fNext)) break;
      if (Math.abs(fNext) < Math.abs(bestF)) {
        bestX = xNext;
        bestF = fNext;
      }
      if (Math.abs(fNext) <= tol) {
        return { converged: true, x: xNext, fx: fNext + target, error: Math.abs(fNext), iterations: iter };
      }
      x0 = x1; f0 = f1;
      x1 = xNext; f1 = fNext;
    }

    return {
      converged: Math.abs(bestF) <= tol * 10,
      x: bestX,
      fx: bestF + target,
      error: Math.abs(bestF),
      iterations: maxIter
    };
  }

  // 3.6: 1-Variable & 2-Variable What-If Sensitivity Tables
  function sensitivity1D(inputs, evalFn) {
    return (inputs || []).map(function (v) {
      return { input: v, output: evalFn(v) };
    });
  }

  function sensitivity2D(rowInputs, colInputs, evalFn) {
    var rows = rowInputs || [];
    var cols = colInputs || [];
    var matrix = rows.map(function (r) {
      return cols.map(function (c) {
        return evalFn(r, c);
      });
    });
    return { rowInputs: rows.slice(), colInputs: cols.slice(), matrix: matrix };
  }

  // 3.7: Inline Cell Sparklines (LINE, BAR, WINLOSS lightweight SVG)
  function renderSparklineSVG(values, options) {
    var opts = Object.assign({
      type: 'LINE',
      width: 100,
      height: 28,
      color: '#2563eb',
      negColor: '#dc2626'
    }, options || {});
    var nums = (values || []).map(toNum).filter(function (n) { return !isNaN(n); });
    var w = Math.max(20, Number(opts.width) || 100);
    var h = Math.max(12, Number(opts.height) || 28);
    if (!nums.length) {
      return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"></svg>';
    }

    var type = String(opts.type || 'LINE').toUpperCase();
    var pad = 3;
    var innerW = w - pad * 2;
    var innerH = h - pad * 2;
    var minV = Math.min.apply(null, nums);
    var maxV = Math.max.apply(null, nums);
    var span = maxV - minV || 1;
    var body = '';

    if (type === 'LINE') {
      var pts = nums.map(function (v, idx) {
        var x = nums.length === 1 ? w / 2 : pad + (idx / (nums.length - 1)) * innerW;
        var y = pad + (1 - (v - minV) / span) * innerH;
        return x.toFixed(1) + ',' + y.toFixed(1);
      });
      var _escAttr = function (s) { return String(s || '').replace(/[&<>"']/g, function (ch) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]; }); };
      body = '<polyline fill="none" stroke="' + _escAttr(opts.color) + '" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" points="' + pts.join(' ') + '" />';
    } else if (type === 'BAR') {
      var _escAttr = function (s) { return String(s || '').replace(/[&<>"']/g, function (ch) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]; }); };
      var barW = Math.max(2, innerW / nums.length - 1.5);
      var zeroY = minV < 0 && maxV > 0 ? pad + (maxV / span) * innerH : (maxV <= 0 ? pad : h - pad);
      body = nums.map(function (v, idx) {
        var x = pad + idx * (innerW / nums.length);
        var valY = pad + (1 - (v - minV) / span) * innerH;
        var y = Math.min(zeroY, valY);
        var bh = Math.max(1.5, Math.abs(valY - zeroY));
        var fill = _escAttr(v < 0 ? opts.negColor : opts.color);
        return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="1" fill="' + fill + '" />';
      }).join('');
    } else {
      // WINLOSS
      var _escAttr = function (s) { return String(s || '').replace(/[&<>"']/g, function (ch) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]; }); };
      var midY = h / 2;
      var slotW = Math.max(2, innerW / nums.length - 1.5);
      var halfH = innerH * 0.42;
      body = '<line x1="' + pad + '" y1="' + midY.toFixed(1) + '" x2="' + (w - pad) + '" y2="' + midY.toFixed(1) + '" stroke="#cbd5e1" stroke-width="0.75" />';
      body += nums.map(function (v, idx) {
        if (v === 0) return '';
        var x = pad + idx * (innerW / nums.length);
        var y = v > 0 ? midY - halfH : midY;
        var fill = _escAttr(v > 0 ? opts.color : opts.negColor);
        return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + slotW.toFixed(1) + '" height="' + halfH.toFixed(1) + '" rx="1" fill="' + fill + '" />';
      }).join('');
    }

    var _escType = String(type || '').replace(/[&<>"']/g, function (ch) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]; });
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Sparkline ' + _escType + '">' + body + '</svg>';
  }

  // 3.8: Named Ranges Registry
  function createNamedRangeStore() {
    var map = Object.create(null);

    function set(name, ref) {
      var clean = String(name || '').trim();
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(clean)) {
        throw new Error('Invalid named range identifier: ' + clean);
      }
      map[clean] = String(ref || '').trim().toUpperCase();
      return { name: clean, ref: map[clean] };
    }

    function get(name) {
      return map[String(name || '').trim()] || null;
    }

    function remove(name) {
      delete map[String(name || '').trim()];
    }

    function list() {
      return Object.keys(map).map(function (k) { return { name: k, ref: map[k] }; });
    }

    function resolveFormula(formula) {
      var str = String(formula || '');
      var names = Object.keys(map).sort(function (a, b) { return b.length - a.length; });
      if (!names.length) return str;
      // Split around double-quoted string literals so we don't rewrite strings
      var parts = str.split(/("[^"]*")/g);
      for (var p = 0; p < parts.length; p++) {
        if (parts[p].startsWith('"') && parts[p].endsWith('"')) continue;
        for (var i = 0; i < names.length; i++) {
          var n = names[i];
          var re = new RegExp('\\b' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g');
          parts[p] = parts[p].replace(re, map[n]);
        }
      }
      return parts.join('');
    }

    return { set: set, get: get, remove: remove, list: list, resolveFormula: resolveFormula };
  }

  // 3.9: Formula Auditing Engine (Trace Precedents, Dependents, Step Evaluator)
  function colLettersToIndex(letters) {
    var col = 0;
    var up = letters.toUpperCase();
    for (var i = 0; i < up.length; i++) {
      col = col * 26 + (up.charCodeAt(i) - 64);
    }
    return col - 1;
  }

  function indexToColLetters(idx) {
    var n = idx + 1;
    var s = '';
    while (n > 0) {
      var rem = (n - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function expandRange(a, b) {
    var m1 = /^\$?([A-Z]+)\$?(\d+)$/i.exec(a);
    var m2 = /^\$?([A-Z]+)\$?(\d+)$/i.exec(b);
    if (!m1 || !m2) return [];
    var c1 = colLettersToIndex(m1[1]), r1 = parseInt(m1[2], 10);
    var c2 = colLettersToIndex(m2[1]), r2 = parseInt(m2[2], 10);
    var out = [];
    var rLo = Math.min(r1, r2), rHi = Math.max(r1, r2);
    var cLo = Math.min(c1, c2), cHi = Math.max(c1, c2);
    for (var r = rLo; r <= rHi; r++) {
      for (var c = cLo; c <= cHi; c++) {
        out.push(indexToColLetters(c) + r);
      }
    }
    return out;
  }

  function parseReferences(formula, namedStore) {
    var resolved = namedStore ? namedStore.resolveFormula(formula) : String(formula || '');
    var refs = [];
    var seen = Object.create(null);
    var rangeRe = /\$?([A-Z]+)\$?(\d+):\$?([A-Z]+)\$?(\d+)/gi;
    var stripped = resolved.replace(rangeRe, function (_m, c1, r1, c2, r2) {
      var cells = expandRange(c1 + r1, c2 + r2);
      cells.forEach(function (cell) {
        if (!seen[cell]) { seen[cell] = true; refs.push(cell); }
      });
      return ' ';
    });
    var cellRe = /\$?([A-Z]+)\$?(\d+)/gi;
    var m;
    while ((m = cellRe.exec(stripped)) !== null) {
      var ref = m[1].toUpperCase() + m[2];
      if (!seen[ref]) { seen[ref] = true; refs.push(ref); }
    }
    return refs;
  }

  function tracePrecedents(cellRef, formulaMap, namedStore) {
    var start = String(cellRef || '').toUpperCase();
    var direct = formulaMap && formulaMap[start] ? parseReferences(formulaMap[start], namedStore) : [];
    var all = [];
    var visited = Object.create(null);
    var queue = direct.slice();
    visited[start] = true;
    while (queue.length) {
      var cur = queue.shift();
      if (visited[cur]) continue;
      visited[cur] = true;
      all.push(cur);
      if (formulaMap && formulaMap[cur]) {
        parseReferences(formulaMap[cur], namedStore).forEach(function (nxt) {
          if (!visited[nxt]) queue.push(nxt);
        });
      }
    }
    return { cell: start, direct: direct, transitive: all };
  }

  function traceDependents(cellRef, formulaMap, namedStore) {
    var target = String(cellRef || '').toUpperCase();
    var rev = Object.create(null);
    var keys = Object.keys(formulaMap || {});
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i].toUpperCase();
      var refs = parseReferences(formulaMap[keys[i]], namedStore);
      refs.forEach(function (r) {
        if (!rev[r]) rev[r] = [];
        if (rev[r].indexOf(k) === -1) rev[r].push(k);
      });
    }
    var direct = (rev[target] || []).slice();
    var all = [];
    var visited = Object.create(null);
    visited[target] = true;
    var queue = direct.slice();
    while (queue.length) {
      var cur = queue.shift();
      if (visited[cur]) continue;
      visited[cur] = true;
      all.push(cur);
      (rev[cur] || []).forEach(function (nxt) {
        if (!visited[nxt]) queue.push(nxt);
      });
    }
    return { cell: target, direct: direct, transitive: all };
  }

  function evaluateSteps(formula, valueMap, namedStore) {
    var raw = String(formula || '').trim();
    var steps = [{ stage: 'raw', expr: raw }];
    var resolved = namedStore ? namedStore.resolveFormula(raw) : raw;
    if (resolved !== raw) steps.push({ stage: 'namedRanges', expr: resolved });

    var expr = resolved.startsWith('=') ? resolved.slice(1) : resolved;
    // Expand simple SUM(A1:A3) / AVG(A1:A3)
    expr = expr.replace(/\b(SUM|AVERAGE|AVG|COUNT|MIN|MAX)\(([^)]+)\)/gi, function (_m, fn, arg) {
      var refs = parseReferences(arg, namedStore);
      var vals = refs.map(function (r) { return toNum(valueMap && valueMap[r]); }).filter(function (n) { return !isNaN(n); });
      var fUp = fn.toUpperCase();
      if (fUp === 'SUM') return String(vals.reduce(function (a, b) { return a + b; }, 0));
      if (fUp === 'AVERAGE' || fUp === 'AVG') return String(vals.length ? vals.reduce(function (a, b) { return a + b; }, 0) / vals.length : 0);
      if (fUp === 'COUNT') return String(vals.length);
      if (fUp === 'MIN') return String(vals.length ? Math.min.apply(null, vals) : 0);
      if (fUp === 'MAX') return String(vals.length ? Math.max.apply(null, vals) : 0);
      return '0';
    });

    var substituted = expr.replace(/\$?([A-Z]+)\$?(\d+)/gi, function (_m, c, r) {
      var key = c.toUpperCase() + r;
      var v = valueMap && Object.prototype.hasOwnProperty.call(valueMap, key) ? toNum(valueMap[key]) : 0;
      return isNaN(v) ? '0' : String(v);
    });
    steps.push({ stage: 'substituted', expr: '=' + substituted });

    var result = NaN;
    if (/^[0-9+\-*/().\s]+$/.test(substituted)) {
      try {
        result = Function('"use strict"; return (' + substituted + ');')();
      } catch (_e) {
        result = NaN;
      }
    }
    steps.push({ stage: 'result', expr: isFinite(result) ? String(result) : '#ERR' });
    return { result: result, steps: steps };
  }

  // 3.10: Freeze Panes Configuration
  function createFreezePanesManager() {
    var state = { rows: 0, cols: 0 };
    return {
      freezeTopRow: function () { state.rows = 1; return Object.assign({}, state); },
      freezeFirstCol: function () { state.cols = 1; return Object.assign({}, state); },
      freezeCustom: function (r, c) {
        state.rows = Math.max(0, Math.min(20, parseInt(r, 10) || 0));
        state.cols = Math.max(0, Math.min(10, parseInt(c, 10) || 0));
        return Object.assign({}, state);
      },
      unfreeze: function () { state.rows = 0; state.cols = 0; return Object.assign({}, state); },
      getState: function () { return Object.assign({}, state); }
    };
  }

  // 3.11: Column Auto-Filter Pills
  function getDistinctValues(rows, colIdx) {
    var set = Object.create(null);
    var out = [];
    for (var i = 0; i < (rows || []).length; i++) {
      var v = rows[i] && rows[i][colIdx] !== undefined ? String(rows[i][colIdx]) : '';
      if (!set[v]) { set[v] = true; out.push(v); }
    }
    return out.sort(function (a, b) { return a.localeCompare(b, undefined, { numeric: true }); });
  }

  function applyAutoFilter(rows, colIdx, opts) {
    var o = opts || {};
    var selected = Array.isArray(o.selectedValues) ? o.selectedValues.map(String) : null;
    var out = (rows || []).map(function (row, idx) { return { rowIndex: idx, row: row }; });
    if (selected) {
      out = out.filter(function (item) {
        var v = item.row && item.row[colIdx] !== undefined ? String(item.row[colIdx]) : '';
        return selected.indexOf(v) !== -1;
      });
    }
    if (o.sort === 'asc' || o.sort === 'desc') {
      var dir = o.sort === 'asc' ? 1 : -1;
      out.sort(function (a, b) {
        var va = a.row[colIdx], vb = b.row[colIdx];
        var na = toNum(va), nb = toNum(vb);
        if (!isNaN(na) && !isNaN(nb)) return (na - nb) * dir;
        return String(va || '').localeCompare(String(vb || ''), undefined, { numeric: true }) * dir;
      });
    }
    return out;
  }

  // 3.12: Group & Subtotal Aggregator
  function groupSubtotal(rows, groupColIdx, valueColIdx, agg) {
    var mode = String(agg || 'SUM').toUpperCase();
    var groups = Object.create(null);
    var order = [];
    var allNums = [];

    for (var i = 0; i < (rows || []).length; i++) {
      var r = rows[i] || [];
      var rawKey = r[groupColIdx];
      var key = (rawKey === undefined || rawKey === null || String(rawKey).trim() === '') ? '(Blank)' : String(rawKey).trim();
      if (!groups[key]) { groups[key] = []; order.push(key); }
      var n = toNum(r[valueColIdx]);
      if (!isNaN(n)) {
        groups[key].push(n);
        allNums.push(n);
      }
    }

    function compute(arr) {
      if (mode === 'COUNT') return arr.length;
      if (!arr.length) return 0;
      if (mode === 'SUM') return arr.reduce(function (a, b) { return a + b; }, 0);
      if (mode === 'AVG' || mode === 'AVERAGE') return arr.reduce(function (a, b) { return a + b; }, 0) / arr.length;
      if (mode === 'MIN') return Math.min.apply(null, arr);
      if (mode === 'MAX') return Math.max.apply(null, arr);
      return arr.reduce(function (a, b) { return a + b; }, 0);
    }

    var summary = order.map(function (k) {
      return { group: k, count: groups[k].length, value: compute(groups[k]) };
    });
    return {
      mode: mode,
      groups: summary,
      grandTotal: compute(allNums),
      totalCount: allNums.length
    };
  }

  window.__sdsV83 = {
    version: '8.3.0',
    createConditionalFormatEngine: createConditionalFormatEngine,
    createDataValidationEngine: createDataValidationEngine,
    goalSeek: goalSeek,
    sensitivity1D: sensitivity1D,
    sensitivity2D: sensitivity2D,
    renderSparklineSVG: renderSparklineSVG,
    createNamedRangeStore: createNamedRangeStore,
    parseReferences: parseReferences,
    tracePrecedents: tracePrecedents,
    traceDependents: traceDependents,
    evaluateSteps: evaluateSteps,
    createFreezePanesManager: createFreezePanesManager,
    getDistinctValues: getDistinctValues,
    applyAutoFilter: applyAutoFilter,
    groupSubtotal: groupSubtotal
  };
})();

(function () {
  'use strict';

  var MODAL_ID = 'v83SheetsAnalyticsModal';
  var MODULE_ID = 'v83-sheets-analytics';
  var mounted = false;
  var cfEngine = null;
  var dvEngine = null;
  var namedStore = null;
  var freezeMgr = null;

  function ensureEngines() {
    var api = window.__sdsV83;
    if (!api) return null;
    if (!cfEngine) cfEngine = api.createConditionalFormatEngine();
    if (!dvEngine) dvEngine = api.createDataValidationEngine();
    if (!namedStore) {
      namedStore = api.createNamedRangeStore();
      try { namedStore.set('TaxRate', 'B2'); namedStore.set('Revenue', 'B1'); } catch (_e) {}
    }
    if (!freezeMgr) freezeMgr = api.createFreezePanesManager();
    return api;
  }

  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function clampModalToViewport(modal) {
    if (!modal || !window.visualViewport) return;
    var vh = Math.floor(window.visualViewport.height || window.innerHeight || 700);
    var card = modal.querySelector('.v83-card');
    if (card) card.style.maxHeight = Math.max(280, vh - 24) + 'px';
  }

  function mountModal() {
    if (mounted && document.getElementById(MODAL_ID)) return document.getElementById(MODAL_ID);
    ensureEngines();

    var modal = document.createElement('div');
    modal.id = MODAL_ID;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Sheets Pro Analytics');
    modal.style.cssText = 'position:fixed;inset:0;z-index:99985;display:none;align-items:center;justify-content:center;background:rgba(15,23,42,.58);padding:12px;height:100dvh;box-sizing:border-box;';

    modal.innerHTML = '' +
      '<div class="v83-card" style="width:min(920px,100%);max-height:calc(100dvh - 24px);display:flex;flex-direction:column;background:#ffffff;color:#0f172a;border-radius:14px;box-shadow:0 24px 64px rgba(0,0,0,.35);overflow:hidden;font-family:system-ui,-apple-system,sans-serif;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;background:#0f172a;color:#f8fafc;">' +
          '<strong style="font-size:15px;">📊 Sheets Pro Analytics (v8.3)</strong>' +
          '<button type="button" id="v83CloseBtn" style="min-height:40px;min-width:40px;padding:0 12px;border:none;border-radius:8px;background:#334155;color:#fff;font-size:14px;cursor:pointer;">✕</button>' +
        '</div>' +
        '<div id="v83Tabs" style="display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px;background:#f1f5f9;border-bottom:1px solid #e2e8f0;">' +
          '<button type="button" class="v83-tab" data-tab="cf" style="min-height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;background:#0f172a;color:#fff;font-size:13px;cursor:pointer;">Cond. Format &amp; Sparklines</button>' +
          '<button type="button" class="v83-tab" data-tab="dv" style="min-height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:13px;cursor:pointer;">Data Validation</button>' +
          '<button type="button" class="v83-tab" data-tab="whatif" style="min-height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:13px;cursor:pointer;">Goal Seek &amp; What-If</button>' +
          '<button type="button" class="v83-tab" data-tab="audit" style="min-height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:13px;cursor:pointer;">Named Ranges &amp; Audit</button>' +
          '<button type="button" class="v83-tab" data-tab="filter" style="min-height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:13px;cursor:pointer;">Filter &amp; Subtotal</button>' +
          '<button type="button" class="v83-tab" data-tab="freeze" style="min-height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:13px;cursor:pointer;">Freeze Panes</button>' +
        '</div>' +
        '<div id="v83Body" style="padding:14px;overflow-y:auto;flex:1;display:flex;flex-direction:column;gap:12px;">' +
          '<div class="v83-pane" data-pane="cf">' +
            '<label style="display:block;font-weight:600;margin-bottom:4px;">Series (comma-separated numbers)</label>' +
            '<input id="v83CfSeries" type="text" value="12, 45, -8, 67, 45, 92, 31" style="width:100%;min-height:40px;font-size:16px;padding:6px 10px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;" />' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">' +
              '<select id="v83CfType" style="min-height:40px;font-size:16px;padding:0 10px;border:1px solid #cbd5e1;border-radius:8px;">' +
                '<option value="colorScale">3-Color Scale</option><option value="dataBar">Data Bars</option><option value="gt">Greater Than 50</option><option value="duplicate">Highlight Duplicates</option>' +
              '</select>' +
              '<select id="v83SparkType" style="min-height:40px;font-size:16px;padding:0 10px;border:1px solid #cbd5e1;border-radius:8px;">' +
                '<option value="LINE">Sparkline: LINE</option><option value="BAR">Sparkline: BAR</option><option value="WINLOSS">Sparkline: WINLOSS</option>' +
              '</select>' +
              '<button type="button" id="v83CfRunBtn" style="min-height:40px;padding:0 14px;border:none;border-radius:8px;background:#2563eb;color:#fff;font-size:14px;cursor:pointer;">Preview</button>' +
            '</div>' +
            '<div id="v83CfOut" style="margin-top:10px;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;"></div>' +
          '</div>' +
          '<div class="v83-pane" data-pane="dv" style="display:none;">' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">' +
              '<input id="v83DvRef" type="text" value="B2" placeholder="Cell Ref" style="min-height:40px;font-size:16px;padding:6px 10px;border:1px solid #cbd5e1;border-radius:8px;" />' +
              '<select id="v83DvType" style="min-height:40px;font-size:16px;padding:0 10px;border:1px solid #cbd5e1;border-radius:8px;">' +
                '<option value="list">Dropdown List</option><option value="numberRange">Number Range (0-100)</option><option value="textLength">Text Length (2-20)</option>' +
              '</select>' +
              '<input id="v83DvTest" type="text" value="Open" placeholder="Test Value" style="min-height:40px;font-size:16px;padding:6px 10px;border:1px solid #cbd5e1;border-radius:8px;" />' +
            '</div>' +
            '<button type="button" id="v83DvRunBtn" style="margin-top:8px;min-height:40px;padding:0 14px;border:none;border-radius:8px;background:#2563eb;color:#fff;font-size:14px;cursor:pointer;">Validate Cell</button>' +
            '<div id="v83DvOut" style="margin-top:10px;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;"></div>' +
          '</div>' +
          '<div class="v83-pane" data-pane="whatif" style="display:none;">' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">' +
              '<input id="v83GsTarget" type="number" value="1000" placeholder="Target Value" style="min-height:40px;font-size:16px;padding:6px 10px;border:1px solid #cbd5e1;border-radius:8px;" />' +
              '<input id="v83GsGuess" type="number" value="10" placeholder="Initial Guess" style="min-height:40px;font-size:16px;padding:6px 10px;border:1px solid #cbd5e1;border-radius:8px;" />' +
              '<button type="button" id="v83GsRunBtn" style="min-height:40px;padding:0 14px;border:none;border-radius:8px;background:#2563eb;color:#fff;font-size:14px;cursor:pointer;">Solve Goal Seek (x² + 5x)</button>' +
            '</div>' +
            '<div id="v83GsOut" style="margin-top:10px;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;"></div>' +
          '</div>' +
          '<div class="v83-pane" data-pane="audit" style="display:none;">' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
              '<input id="v83AuditFormula" type="text" value="=Revenue*(1+TaxRate)" style="flex:1;min-width:200px;min-height:40px;font-size:16px;padding:6px 10px;border:1px solid #cbd5e1;border-radius:8px;" />' +
              '<button type="button" id="v83AuditRunBtn" style="min-height:40px;padding:0 14px;border:none;border-radius:8px;background:#2563eb;color:#fff;font-size:14px;cursor:pointer;">Trace &amp; Step Eval</button>' +
            '</div>' +
            '<div id="v83AuditOut" style="margin-top:10px;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;"></div>' +
          '</div>' +
          '<div class="v83-pane" data-pane="filter" style="display:none;">' +
            '<button type="button" id="v83FilterRunBtn" style="min-height:40px;padding:0 14px;border:none;border-radius:8px;background:#2563eb;color:#fff;font-size:14px;cursor:pointer;">Run Live Group &amp; Subtotal</button>' +
            '<div id="v83FilterOut" style="margin-top:10px;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;"></div>' +
          '</div>' +
          '<div class="v83-pane" data-pane="freeze" style="display:none;">' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
              '<button type="button" id="v83FreezeRow" style="min-height:40px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px;cursor:pointer;">Freeze Top Row</button>' +
              '<button type="button" id="v83FreezeCol" style="min-height:40px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px;cursor:pointer;">Freeze First Col</button>' +
              '<button type="button" id="v83FreezeCustom" style="min-height:40px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px;cursor:pointer;">Freeze 2×2</button>' +
              '<button type="button" id="v83Unfreeze" style="min-height:40px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px;cursor:pointer;">Unfreeze</button>' +
            '</div>' +
            '<div id="v83FreezeOut" style="margin-top:10px;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">Freeze state: 0 rows, 0 cols</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);
    mounted = true;

    modal.querySelector('#v83CloseBtn').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    modal.querySelectorAll('.v83-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tab = btn.getAttribute('data-tab');
        modal.querySelectorAll('.v83-tab').forEach(function (b) {
          var active = b === btn;
          b.style.background = active ? '#0f172a' : '#fff';
          b.style.color = active ? '#fff' : '#0f172a';
        });
        modal.querySelectorAll('.v83-pane').forEach(function (p) {
          p.style.display = p.getAttribute('data-pane') === tab ? 'block' : 'none';
        });
      });
    });

    modal.querySelector('#v83CfRunBtn').addEventListener('click', function () {
      var api = ensureEngines();
      var vals = modal.querySelector('#v83CfSeries').value.split(',').map(function (x) { return x.trim(); });
      var cfType = modal.querySelector('#v83CfType').value;
      var spType = modal.querySelector('#v83SparkType').value;
      cfEngine.clearRules();
      cfEngine.addRule({ type: cfType, value: 50, bg: '#fef08a', color: '#854d0e' });
      var styles = cfEngine.evaluateSeries(vals);
      var svg = api.renderSparklineSVG(vals, { type: spType, width: 160, height: 34 });
      var cells = vals.map(function (v, idx) {
        var st = styles[idx];
        var safeBar = escHtml(st.barColor || '#3b82f6');
        var bg = st.barPct ? 'linear-gradient(90deg,' + safeBar + '33 ' + Number(st.barPct) + '%,transparent ' + Number(st.barPct) + '%)' : escHtml(st.bg || '#fff');
        return '<span style="display:inline-block;padding:4px 8px;margin:2px;border:1px solid #cbd5e1;border-radius:6px;background:' + bg + ';color:' + escHtml(st.color || '#0f172a') + ';">' + escHtml(v) + '</span>';
      }).join('');
      modal.querySelector('#v83CfOut').innerHTML = '<div style="margin-bottom:8px;">' + svg + '</div><div>' + cells + '</div>';
    });

    modal.querySelector('#v83DvRunBtn').addEventListener('click', function () {
      ensureEngines();
      var ref = (modal.querySelector('#v83DvRef').value || 'B2').trim().toUpperCase();
      var type = modal.querySelector('#v83DvType').value;
      var val = modal.querySelector('#v83DvTest').value;
      if (type === 'list') dvEngine.setRule(ref, { type: 'list', items: ['Open', 'In Progress', 'Done'], message: 'Pick Open, In Progress, or Done' });
      else if (type === 'numberRange') dvEngine.setRule(ref, { type: 'numberRange', min: 0, max: 100, message: 'Must be 0 to 100' });
      else dvEngine.setRule(ref, { type: 'textLength', minLen: 2, maxLen: 20, message: 'Length 2-20 chars' });
      var s5 = window.__sdsV6S5, sh = s5 && typeof s5.activeSheet === 'function' ? s5.activeSheet() : null;
      if (sh && typeof s5.parseCellRef === 'function') {
        var parsed = s5.parseCellRef(ref);
        if (parsed) {
          sh.validations = sh.validations || {};
          if (type === 'list') sh.validations[parsed.row + ',' + parsed.col] = 'Open, In Progress, Done';
          if (typeof s5.renderVirtualGrid === 'function') s5.renderVirtualGrid();
          if (typeof s5.scheduleSave === 'function') s5.scheduleSave();
        }
      }
      var res = dvEngine.validateCell(ref, val);
      modal.querySelector('#v83DvOut').innerHTML = res.valid
        ? '<span style="color:#166534;font-weight:600;">✓ Valid value for ' + escHtml(ref) + ' (applied to live sheet)</span>'
        : '<span style="color:#b91c1c;font-weight:600;">✕ Invalid (' + escHtml(ref) + '): ' + escHtml(res.message) + '</span>';
    });

    modal.querySelector('#v83GsRunBtn').addEventListener('click', function () {
      var api = ensureEngines();
      var target = Number(modal.querySelector('#v83GsTarget').value || 1000);
      var guess = Number(modal.querySelector('#v83GsGuess').value || 10);
      var res = api.goalSeek({ target: target, initialGuess: guess, evalFn: function (x) { return x * x + 5 * x; } });
      var sens = api.sensitivity1D([guess * 0.5, guess, guess * 1.5, res.x], function (x) { return Number((x * x + 5 * x).toFixed(2)); });
      var okRoot = res.converged && Number.isFinite(res.x) && Number.isFinite(res.fx);
      modal.querySelector('#v83GsOut').innerHTML = okRoot
        ? ('<div><strong>Solved x:</strong> ' + res.x.toFixed(6) + ' (f(x)=' + res.fx.toFixed(4) + ', ' + res.iterations + ' iters)</div>' +
           '<div style="margin-top:6px;font-size:13px;">1D What-If: ' + sens.map(function (r) { return r.input.toFixed(2) + ' → ' + r.output; }).join(' | ') + '</div>')
        : ('<div style="color:#b45309;"><strong>Did not converge</strong> (no real root or tolerance unmet after ' + res.iterations + ' iters; closest x=' + (Number.isFinite(res.x) ? res.x.toFixed(4) : 'NaN') + ', error=' + (Number.isFinite(res.error) ? res.error.toFixed(4) : 'N/A') + ').</div>');
    });

    modal.querySelector('#v83AuditRunBtn').addEventListener('click', function () {
      var api = ensureEngines();
      var f = modal.querySelector('#v83AuditFormula').value;
      var stepRes = api.evaluateSteps(f, { B1: 500, B2: 0.18 }, namedStore);
      var prec = api.parseReferences(f, namedStore);
      modal.querySelector('#v83AuditOut').innerHTML =
        '<div><strong>Precedents:</strong> ' + escHtml(prec.join(', ') || 'None') + '</div>' +
        '<div style="margin-top:6px;">' + stepRes.steps.map(function (s) {
          return '<div><code>' + escHtml(s.stage) + '</code>: ' + escHtml(s.expr) + '</div>';
        }).join('') + '</div>';
    });

    modal.querySelector('#v83FilterRunBtn').addEventListener('click', function () {
      var api = ensureEngines();
      var s5 = window.__sdsV6S5, sh = s5 && typeof s5.activeSheet === 'function' ? s5.activeSheet() : null;
      var comp = (s5 && sh && s5.getState && s5.getState().computed && s5.getState().computed[sh.id]) || {};
      var liveRows = [];
      if (sh && sh.cells) {
        var maxR = 0;
        Object.keys(sh.cells).forEach(function (k) { var rr = Number(k.split(',')[0]); if (rr > maxR) maxR = rr; });
        for (var r = 1; r <= maxR; r++) {
          var g = comp[r + ',0'] !== undefined ? comp[r + ',0'] : sh.cells[r + ',0'];
          var v = comp[r + ',1'] !== undefined ? comp[r + ',1'] : sh.cells[r + ',1'];
          if (g != null && String(g).trim() && !/^(grand\s+)?total\b/i.test(String(g).trim()) && Number.isFinite(Number(v))) {
            liveRows.push([String(g), Number(v)]);
          }
        }
      }
      var dataRows = liveRows.length ? liveRows : [['No numeric rows in active sheet', 0]];
      var sub = api.groupSubtotal(dataRows, 0, 1, 'SUM');
      modal.querySelector('#v83FilterOut').innerHTML =
        sub.groups.map(function (g) { return '<div><strong>' + escHtml(g.group) + '</strong>: SUM = ' + g.value + ' (n=' + g.count + ')</div>'; }).join('') +
        '<div style="margin-top:6px;font-weight:700;">Live Grand Total: ' + sub.grandTotal + '</div>';
    });

    function showFreeze(st) {
      var s5 = window.__sdsV6S5, sh = s5 && typeof s5.activeSheet === 'function' ? s5.activeSheet() : null;
      if (sh) {
        sh.freezeRow = st.rows > 0;
        sh.freezeCol = st.cols > 0;
        if (typeof s5.renderVirtualGrid === 'function') s5.renderVirtualGrid();
        if (typeof s5.scheduleSave === 'function') s5.scheduleSave();
      }
      modal.querySelector('#v83FreezeOut').textContent = 'Freeze state applied to live sheet: ' + st.rows + ' rows, ' + st.cols + ' cols';
    }
    modal.querySelector('#v83FreezeRow').addEventListener('click', function () { showFreeze(freezeMgr.freezeTopRow()); });
    modal.querySelector('#v83FreezeCol').addEventListener('click', function () { showFreeze(freezeMgr.freezeFirstCol()); });
    modal.querySelector('#v83FreezeCustom').addEventListener('click', function () { showFreeze(freezeMgr.freezeCustom(2, 2)); });
    modal.querySelector('#v83Unfreeze').addEventListener('click', function () { showFreeze(freezeMgr.unfreeze()); });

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

  function injectSheetTrigger() {
    var anchor = document.getElementById('s5RecalcBtn');
    if (!anchor || document.getElementById('v83SheetsProTriggerBtn')) return;
    var btn = document.createElement('button');
    btn.id = 'v83SheetsProTriggerBtn';
    btn.type = 'button';
    btn.className = 's5-btn';
    btn.title = 'Sheets Pro Analytics (Conditional Format, Goal Seek, Sparklines, Audit)';
    btn.textContent = '📊 Pro';
    btn.style.cssText = 'min-height:32px;padding:0 10px;font-weight:600;';
    btn.addEventListener('click', openModal);
    anchor.parentNode.insertBefore(btn, anchor.nextSibling);
  }

  function registerLazy() {
    if (window.__sdsV7Lazy && typeof window.__sdsV7Lazy.register === 'function') {
      window.__sdsV7Lazy.register(MODULE_ID, {
        label: 'Sheets Pro Analytics (v8.3)',
        activate: mountModal,
        suspend: suspendModule
      });
    }
  }

  window.__sdsV83Open = openModal;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      registerLazy();
      injectSheetTrigger();
    });
  } else {
    registerLazy();
    injectSheetTrigger();
  }
})();
;

/* === Round 1 Parity Upgrade (v9.0-r3 Hardened): r1_02_sheet_pro.js === */
;
/* === SDS PDF Studio v9.0-r2 — Round 1 Feature: Sheet Pro Parity (r1_02_sheet_pro.js) ===
 * Implements:
 *   1. Modern Excel 365 Formula Pack (20 functions) in window.__sdsV6S10Funcs & window.__sdsR1SheetFuncs
 *      XLOOKUP, XMATCH, FILTER, SORT, UNIQUE, TEXTSPLIT, TEXTJOIN, SWITCH, IFS,
 *      MAXIFS, MINIFS, COUNTIFS, SUMIFS, IFNA, EOMONTH, WORKDAY, NETWORKDAYS, PMT, NPV, IRR
 *   2. Conditional Formatting modal & live cell renderer (Color Scales, Data Bars, Top/Bottom N, Duplicates)
 *   3. Interactive Pivot Table Builder modal (Rows, Columns, Values SUM/AVG/COUNT/MIN/MAX + live preview + Export CSV / Insert Sheet)
 *   4. Patched SheetJS 0.20.3 multi-sheet .xlsx import/export via window.SDSCdn.load('xlsx') + window.SDSExport.download()
 *   5. Freeze Panes toggle (Top Row / First Column)
 *   6. SDSCmd.registerMany(...) commands (module: 'sheet') + window.__sdsR1SheetPro
 */
(function () {
  'use strict';

  if (window.__sdsR1SheetPro) return;

  const STYLE_ID = 'r1Sheet_styles';
  const TOAST_ID = 'r1Sheet_toast';
  const CF_MODAL_ID = 'r1Sheet_cfModal';
  const PIVOT_MODAL_ID = 'r1Sheet_pivotModal';
  const XLSX_INPUT_ID = 'r1Sheet_xlsxFileInput';

  const getS5 = () => window.__sdsV6S5 || null;
  const getS6 = () => window.__sdsV6S6 || null;

  /* --------------------------------------------------------------------------
   * 0. Safe UI helpers (no native dialogs, no backdrop-blur, >=40px tap targets)
   * -------------------------------------------------------------------------- */
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .r1Sheet_overlay {
        position: fixed;
        inset: 0;
        z-index: 9990;
        background: rgba(15, 23, 42, 0.58);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        box-sizing: border-box;
      }
      .r1Sheet_overlay.r1Sheet_hidden { display: none !important; }
      .r1Sheet_dialog {
        width: min(680px, 100%);
        max-height: min(88vh, 760px);
        background: #ffffff;
        color: #0f172a;
        border: 1px solid #cbd5e1;
        border-radius: 12px;
        box-shadow: 0 20px 48px rgba(15, 23, 42, 0.28);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      .r1Sheet_dialogWide {
        width: min(860px, 100%);
      }
      .r1Sheet_header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 16px;
        background: #f8fafc;
        border-bottom: 1px solid #e2e8f0;
      }
      .r1Sheet_title {
        font-size: 16px;
        font-weight: 700;
        margin: 0;
        color: #0f172a;
      }
      .r1Sheet_body {
        padding: 16px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .r1Sheet_footer {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        justify-content: flex-end;
        padding: 12px 16px;
        background: #f8fafc;
        border-top: 1px solid #e2e8f0;
      }
      .r1Sheet_row {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 10px;
        align-items: end;
      }
      .r1Sheet_field {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .r1Sheet_label {
        font-size: 12px;
        font-weight: 600;
        color: #334155;
      }
      .r1Sheet_input,
      .r1Sheet_select {
        min-height: 40px;
        padding: 6px 10px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        background: #ffffff;
        color: #0f172a;
        box-sizing: border-box;
      }
      .r1Sheet_select {
        font-size: 13px;
      }
      .r1Sheet_input {
        font-size: 14px;
      }
      .r1Sheet_btn {
        min-height: 40px;
        min-width: 40px;
        padding: 0 14px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        background: #ffffff;
        color: #0f172a;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .r1Sheet_btn:hover { background: #f1f5f9; }
      .r1Sheet_btnPrimary {
        background: #2563eb;
        border-color: #1d4ed8;
        color: #ffffff;
      }
      .r1Sheet_btnPrimary:hover { background: #1d4ed8; }
      .r1Sheet_btnDanger {
        background: #fef2f2;
        border-color: #fecaca;
        color: #b91c1c;
      }
      .r1Sheet_btnDanger:hover { background: #fee2e2; }
      .r1Sheet_ruleList {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .r1Sheet_ruleItem {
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
      .r1Sheet_previewWrap {
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        overflow: auto;
        max-height: 300px;
        background: #ffffff;
      }
      .r1Sheet_table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12px;
      }
      .r1Sheet_table th,
      .r1Sheet_table td {
        border: 1px solid #e2e8f0;
        padding: 6px 8px;
        text-align: left;
        white-space: nowrap;
      }
      .r1Sheet_table th {
        background: #f1f5f9;
        font-weight: 700;
        position: sticky;
        top: 0;
        z-index: 1;
      }
      .r1Sheet_table td.r1Sheet_num {
        text-align: right;
        font-variant-numeric: tabular-nums;
      }
      .r1Sheet_note {
        font-size: 12px;
        color: #475569;
      }
      #${TOAST_ID} {
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 10020;
        background: #0f172a;
        color: #f8fafc;
        padding: 10px 16px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 600;
        box-shadow: 0 10px 28px rgba(15, 23, 42, 0.3);
        max-width: 92vw;
        text-align: center;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.18s ease;
      }
      #${TOAST_ID}.r1Sheet_show { opacity: 1; }
    `;
    document.head.appendChild(style);
  }

  let toastTimer = null;
  function toast(msg, ms) {
    if (!document.body) return;
    let el = document.getElementById(TOAST_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = TOAST_ID;
      document.body.appendChild(el);
    }
    el.textContent = String(msg || '');
    el.classList.add('r1Sheet_show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove('r1Sheet_show');
    }, ms || 2800);
  }

  function ensureSheetMode() {
    if (window.__sdsV6S3 && typeof window.__sdsV6S3.setWorkspaceMode === 'function') {
      try { window.__sdsV6S3.setWorkspaceMode('sheet'); } catch (_) {}
    }
  }

  function escapeCsvCell(v) {
    const s = v == null ? '' : String(v);
    if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function getSelectionBounds() {
    const s5 = getS5();
    if (!s5) return { r1: 0, c1: 0, r2: 0, c2: 0 };
    const st = typeof s5.getState === 'function' ? s5.getState() : null;
    const sel = (st && st.sel) || { r1: 0, c1: 0, r2: 0, c2: 0 };
    return {
      r1: Math.min(sel.r1, sel.r2),
      c1: Math.min(sel.c1, sel.c2),
      r2: Math.max(sel.r1, sel.r2),
      c2: Math.max(sel.c1, sel.c2)
    };
  }

  function colLabel(c) {
    const s5 = getS5();
    if (s5 && typeof s5.colIndexToLabel === 'function') return s5.colIndexToLabel(c);
    let n = c;
    let out = '';
    while (n >= 0) {
      out = String.fromCharCode((n % 26) + 65) + out;
      n = Math.floor(n / 26) - 1;
    }
    return out;
  }

  function labelToCol(lbl) {
    const s5 = getS5();
    if (s5 && typeof s5.labelToColIndex === 'function') return s5.labelToColIndex(lbl);
    const up = String(lbl || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (!up) return 0;
    let res = 0;
    for (let i = 0; i < up.length; i++) res = res * 26 + (up.charCodeAt(i) - 64);
    return res - 1;
  }

  function formatRangeA1(b) {
    return `${colLabel(b.c1)}${b.r1 + 1}:${colLabel(b.c2)}${b.r2 + 1}`;
  }

  function parseRangeA1(str) {
    const clean = String(str || '').replace(/\$/g, '').trim();
    const m = clean.match(/^([A-Za-z]+)(\d+)(?:\s*:\s*([A-Za-z]+)(\d+))?$/);
    if (!m) return null;
    const c1 = labelToCol(m[1]);
    const r1 = Math.max(0, parseInt(m[2], 10) - 1);
    const c2 = m[3] ? labelToCol(m[3]) : c1;
    const r2 = m[4] ? Math.max(0, parseInt(m[4], 10) - 1) : r1;
    return {
      r1: Math.min(r1, r2),
      c1: Math.min(c1, c2),
      r2: Math.max(r1, r2),
      c2: Math.max(c1, c2)
    };
  }

  function getComputedCell(sh, r, c) {
    const s5 = getS5();
    if (!s5 || !sh) return '';
    const k = s5.cellKey ? s5.cellKey(r, c) : `${r},${c}`;
    const st = s5.getState ? s5.getState() : null;
    if (st && st.computed && st.computed[sh.id] && Object.prototype.hasOwnProperty.call(st.computed[sh.id], k)) {
      return st.computed[sh.id][k];
    }
    const raw = sh.cells && sh.cells[k];
    return raw == null ? '' : raw;
  }

  function detectUsedBounds(sh) {
    const keys = Object.keys((sh && sh.cells) || {});
    if (!keys.length) return { r1: 0, c1: 0, r2: 0, c2: 0, empty: true };
    let r1 = Infinity, c1 = Infinity, r2 = -1, c2 = -1;
    for (let i = 0; i < keys.length; i++) {
      const parts = keys[i].split(',');
      const r = Number(parts[0]);
      const c = Number(parts[1]);
      if (Number.isNaN(r) || Number.isNaN(c)) continue;
      if (r < r1) r1 = r;
      if (c < c1) c1 = c;
      if (r > r2) r2 = r;
      if (c > c2) c2 = c;
    }
    if (r2 < 0) return { r1: 0, c1: 0, r2: 0, c2: 0, empty: true };
    return { r1, c1, r2, c2, empty: false };
  }

  /* --------------------------------------------------------------------------
   * 1. Modern Excel 365 Formula Pack (20 functions)
   *    Contract: fn(args, ev, ctx) -> scalar / error string / serialized array
   * -------------------------------------------------------------------------- */
  const ERR_RE = /^#(DIV\/0!|N\/A|VALUE!|REF!|NAME\?|NUM!|NULL!|CYCLE!|CALC!|SPILL!)$/;
  function fallbackIsErr(v) { return typeof v === 'string' && ERR_RE.test(v); }
  function fallbackToNum(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (v === '' || v == null) return 0;
    const n = Number(String(v).replace(/,/g, '').trim());
    return Number.isFinite(n) ? n : NaN;
  }
  function fallbackToStr(v) { return v == null ? '' : String(v); }
  function fallbackToBool(v) {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number') return v !== 0;
    const s = String(v == null ? '' : v).trim().toLowerCase();
    if (s === 'true') return true;
    if (s === 'false' || s === '') return false;
    return Boolean(s);
  }
  function isRangeObj(v) { return Boolean(v && typeof v === 'object' && v.__range && Array.isArray(v.values)); }
  function toFlat(v) { return isRangeObj(v) ? v.values : (Array.isArray(v) ? v.flat() : [v]); }
  function toMatrix(v) {
    if (isRangeObj(v)) {
      const rows = [];
      for (let r = 0; r < v.rows; r++) {
        rows.push(v.values.slice(r * v.cols, (r + 1) * v.cols));
      }
      return rows;
    }
    if (Array.isArray(v)) {
      return Array.isArray(v[0]) ? v : v.map((x) => [x]);
    }
    return [[v]];
  }
  function formatMatrixResult(rows) {
    if (!rows.length) return '#CALC!';
    if (rows.length === 1 && rows[0].length === 1) return rows[0][0];
    if (rows[0].length === 1) return rows.map((r) => r[0]).join(', ');
    return rows.map((r) => r.join(' | ')).join('; ');
  }

  function matchWildcard(pattern, text) {
    const p = String(pattern == null ? '' : pattern).toLowerCase();
    const t = String(text == null ? '' : text).toLowerCase();
    const reStr = '^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$';
    return new RegExp(reStr).test(t);
  }

  function defaultMatchesCriteria(cellVal, crit) {
    if (crit == null || crit === '') return cellVal === '' || cellVal == null;
    if (typeof crit === 'boolean') return Boolean(cellVal) === crit;
    if (typeof crit === 'number') {
      const cn = Number(cellVal);
      return Number.isFinite(cn) && cn === crit;
    }
    const cs = String(crit).trim();
    const opMatch = cs.match(/^(<=|>=|<>|<|>|=)(.*)$/);
    if (opMatch) {
      const op = opMatch[1];
      const rhsRaw = opMatch[2].trim();
      const rhsNum = Number(rhsRaw);
      const lhsNum = Number(cellVal);
      const bothNum = rhsRaw !== '' && cellVal !== '' && Number.isFinite(rhsNum) && Number.isFinite(lhsNum);
      if (bothNum) {
        if (op === '=') return lhsNum === rhsNum;
        if (op === '<>') return lhsNum !== rhsNum;
        if (op === '<') return lhsNum < rhsNum;
        if (op === '<=') return lhsNum <= rhsNum;
        if (op === '>') return lhsNum > rhsNum;
        if (op === '>=') return lhsNum >= rhsNum;
      }
      const ls = String(cellVal == null ? '' : cellVal).toLowerCase();
      const rs = rhsRaw.toLowerCase();
      if (op === '=') return ls === rs;
      if (op === '<>') return ls !== rs;
      if (op === '<') return ls < rs;
      if (op === '<=') return ls <= rs;
      if (op === '>') return ls > rs;
      if (op === '>=') return ls >= rs;
    }
    if (/[*?]/.test(cs)) return matchWildcard(cs, cellVal);
    const rn = Number(cs);
    const ln = Number(cellVal);
    if (cs !== '' && cellVal !== '' && Number.isFinite(rn) && Number.isFinite(ln)) return ln === rn;
    return String(cellVal == null ? '' : cellVal).toLowerCase() === cs.toLowerCase();
  }

  function valuesEqualCI(a, b) {
    if (a === b) return true;
    const na = Number(a), nb = Number(b);
    if (a !== '' && b !== '' && Number.isFinite(na) && Number.isFinite(nb)) return na === nb;
    return String(a == null ? '' : a).toLowerCase() === String(b == null ? '' : b).toLowerCase();
  }

  function compareMixed(a, b) {
    const na = Number(a), nb = Number(b);
    const aNum = a !== '' && a != null && Number.isFinite(na);
    const bNum = b !== '' && b != null && Number.isFinite(nb);
    if (aNum && bNum) return na - nb;
    return String(a == null ? '' : a).localeCompare(String(b == null ? '' : b), undefined, { numeric: true, sensitivity: 'base' });
  }

  // Excel serial date helpers (1899-12-30 epoch, matches standard Excel/SheetJS)
  const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 30);
  const DAY_MS = 86400000;
  function toDateObj(val) {
    const s5 = getS5();
    if (val instanceof Date && !Number.isNaN(val.getTime())) return val;
    if (typeof val === 'number' && Number.isFinite(val)) {
      if (s5 && typeof s5.serialToDate === 'function') {
        const d = s5.serialToDate(val);
        if (d instanceof Date && !Number.isNaN(d.getTime())) return d;
      }
      return new Date(EXCEL_EPOCH_MS + Math.round(val) * DAY_MS);
    }
    const parsed = Date.parse(String(val || '').trim());
    if (!Number.isNaN(parsed)) return new Date(parsed);
    return null;
  }
  function toSerial(d) {
    const s5 = getS5();
    if (s5 && typeof s5.dateToSerial === 'function') return s5.dateToSerial(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    const utc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    return Math.round((utc - EXCEL_EPOCH_MS) / DAY_MS);
  }
  function dateKeyUTC(d) {
    return `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}`;
  }
  function buildHolidaySet(rawHolidays) {
    const set = new Set();
    if (rawHolidays == null) return set;
    const flat = toFlat(rawHolidays);
    for (let i = 0; i < flat.length; i++) {
      if (flat[i] === '' || flat[i] == null) continue;
      const d = toDateObj(flat[i]);
      if (d) set.add(dateKeyUTC(d));
    }
    return set;
  }

  function findMatchIndex(lookupVal, arr, matchMode, searchMode) {
    const mMode = matchMode == null || matchMode === '' ? 0 : Number(matchMode);
    const sMode = searchMode == null || searchMode === '' ? 1 : Number(searchMode);
    const n = arr.length;
    if (!n) return -1;

    const indices = [];
    if (sMode === -1) {
      for (let i = n - 1; i >= 0; i--) indices.push(i);
    } else {
      for (let i = 0; i < n; i++) indices.push(i);
    }

    if (mMode === 0) {
      for (let k = 0; k < indices.length; k++) {
        const i = indices[k];
        if (valuesEqualCI(arr[i], lookupVal)) return i;
      }
      return -1;
    }
    if (mMode === 2) {
      for (let k = 0; k < indices.length; k++) {
        const i = indices[k];
        if (matchWildcard(lookupVal, arr[i])) return i;
      }
      return -1;
    }
    if (mMode === -1) {
      let bestIdx = -1;
      for (let i = 0; i < n; i++) {
        if (valuesEqualCI(arr[i], lookupVal)) return i;
        if (compareMixed(arr[i], lookupVal) < 0) {
          if (bestIdx === -1 || compareMixed(arr[i], arr[bestIdx]) > 0) bestIdx = i;
        }
      }
      return bestIdx;
    }
    if (mMode === 1) {
      let bestIdx = -1;
      for (let i = 0; i < n; i++) {
        if (valuesEqualCI(arr[i], lookupVal)) return i;
        if (compareMixed(arr[i], lookupVal) > 0) {
          if (bestIdx === -1 || compareMixed(arr[i], arr[bestIdx]) < 0) bestIdx = i;
        }
      }
      return bestIdx;
    }
    return -1;
  }

  function createFormulaPack() {
    const F = {};

    F.XLOOKUP = (args, ev, ctx) => {
      const isErr = (ctx && ctx.isErr) || fallbackIsErr;
      if (args.length < 3) return '#VALUE!';
      const lookupVal = ev(args[0]);
      if (isErr(lookupVal)) return lookupVal;
      const lookupArr = toFlat(ev(args[1]));
      const returnArr = toFlat(ev(args[2]));
      const ifNotFound = args.length >= 4 ? ev(args[3]) : '#N/A';
      const matchMode = args.length >= 5 ? ev(args[4]) : 0;
      const searchMode = args.length >= 6 ? ev(args[5]) : 1;
      const idx = findMatchIndex(lookupVal, lookupArr, matchMode, searchMode);
      if (idx < 0 || idx >= returnArr.length) return ifNotFound;
      return returnArr[idx];
    };

    F.XMATCH = (args, ev, ctx) => {
      const isErr = (ctx && ctx.isErr) || fallbackIsErr;
      if (args.length < 2) return '#VALUE!';
      const lookupVal = ev(args[0]);
      if (isErr(lookupVal)) return lookupVal;
      const lookupArr = toFlat(ev(args[1]));
      const matchMode = args.length >= 3 ? ev(args[2]) : 0;
      const searchMode = args.length >= 4 ? ev(args[3]) : 1;
      const idx = findMatchIndex(lookupVal, lookupArr, matchMode, searchMode);
      return idx < 0 ? '#N/A' : idx + 1;
    };

    F.FILTER = (args, ev, ctx) => {
      const toBool = (ctx && ctx.toBool) || fallbackToBool;
      if (args.length < 2) return '#VALUE!';
      const mat = toMatrix(ev(args[0]));
      const incRaw = ev(args[1]);
      const inc = toFlat(incRaw);
      const ifEmpty = args.length >= 3 ? ev(args[2]) : '#CALC!';
      const out = [];
      for (let r = 0; r < mat.length; r++) {
        if (toBool(inc[r])) out.push(mat[r]);
      }
      if (!out.length) return ifEmpty;
      return formatMatrixResult(out);
    };

    F.SORT = (args, ev) => {
      if (args.length < 1) return '#VALUE!';
      const mat = toMatrix(ev(args[0])).map((row) => row.slice());
      const sortIdx = args.length >= 2 && ev(args[1]) !== '' ? Math.max(1, Number(ev(args[1])) || 1) - 1 : 0;
      const sortOrder = args.length >= 3 && ev(args[2]) !== '' ? Number(ev(args[2])) || 1 : 1;
      const byCol = args.length >= 4 ? Boolean(ev(args[3])) : false;
      if (byCol && mat.length > 0) {
        const numCols = mat[0].length;
        const colOrder = [];
        for (let c = 0; c < numCols; c++) colOrder.push(c);
        colOrder.sort((a, b) => compareMixed(mat[sortIdx]?.[a], mat[sortIdx]?.[b]) * (sortOrder < 0 ? -1 : 1));
        const transposed = mat.map((row) => colOrder.map((c) => row[c]));
        return formatMatrixResult(transposed);
      }
      mat.sort((a, b) => compareMixed(a[sortIdx], b[sortIdx]) * (sortOrder < 0 ? -1 : 1));
      return formatMatrixResult(mat);
    };

    F.UNIQUE = (args, ev) => {
      if (args.length < 1) return '#VALUE!';
      const mat = toMatrix(ev(args[0]));
      const byCol = args.length >= 2 ? Boolean(ev(args[1])) : false;
      const exactlyOnce = args.length >= 3 ? Boolean(ev(args[2])) : false;
      const counts = new Map();
      const items = [];
      if (byCol && mat.length) {
        const nCols = mat[0].length;
        for (let c = 0; c < nCols; c++) {
          const col = mat.map((r) => r[c]);
          const key = col.map((x) => String(x == null ? '' : x).toLowerCase()).join('\x1f');
          counts.set(key, (counts.get(key) || 0) + 1);
          items.push({ key, val: col });
        }
        const kept = [];
        const seen = new Set();
        for (let i = 0; i < items.length; i++) {
          if (exactlyOnce && counts.get(items[i].key) !== 1) continue;
          if (seen.has(items[i].key)) continue;
          seen.add(items[i].key);
          kept.push(items[i].val);
        }
        if (!kept.length) return '#CALC!';
        const out = mat.map((_, rIdx) => kept.map((col) => col[rIdx]));
        return formatMatrixResult(out);
      }
      for (let r = 0; r < mat.length; r++) {
        const key = mat[r].map((x) => String(x == null ? '' : x).toLowerCase()).join('\x1f');
        counts.set(key, (counts.get(key) || 0) + 1);
        items.push({ key, val: mat[r] });
      }
      const out = [];
      const seen = new Set();
      for (let i = 0; i < items.length; i++) {
        if (exactlyOnce && counts.get(items[i].key) !== 1) continue;
        if (seen.has(items[i].key)) continue;
        seen.add(items[i].key);
        out.push(items[i].val);
      }
      return out.length ? formatMatrixResult(out) : '#CALC!';
    };

    F.TEXTSPLIT = (args, ev) => {
      if (args.length < 2) return '#VALUE!';
      const text = String(ev(args[0]) ?? '');
      const colDelim = ev(args[1]);
      const rowDelim = args.length >= 3 ? ev(args[2]) : '';
      const ignoreEmpty = args.length >= 4 ? Boolean(ev(args[3])) : false;
      const splitBy = (str, delim) => {
        if (!delim) return [str];
        const delims = Array.isArray(delim) || isRangeObj(delim) ? toFlat(delim).map(String).filter(Boolean) : [String(delim)];
        if (!delims.length) return [str];
        const re = new RegExp(delims.map((d) => d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
        const parts = str.split(re);
        return ignoreEmpty ? parts.filter((p) => p !== '') : parts;
      };
      const rowParts = rowDelim ? splitBy(text, rowDelim) : [text];
      const mat = rowParts.map((rp) => splitBy(rp, colDelim));
      return formatMatrixResult(mat);
    };

    F.TEXTJOIN = (args, ev, ctx) => {
      const toBool = (ctx && ctx.toBool) || fallbackToBool;
      if (args.length < 3) return '#VALUE!';
      const delim = String(ev(args[0]) ?? '');
      const ignoreEmpty = toBool(ev(args[1]));
      const parts = [];
      for (let i = 2; i < args.length; i++) {
        const flat = toFlat(ev(args[i]));
        for (let j = 0; j < flat.length; j++) {
          const s = flat[j] == null ? '' : String(flat[j]);
          if (ignoreEmpty && s === '') continue;
          parts.push(s);
        }
      }
      return parts.join(delim);
    };

    F.SWITCH = (args, ev) => {
      if (args.length < 3) return '#VALUE!';
      const expr = ev(args[0]);
      const hasDefault = (args.length - 1) % 2 === 1;
      const pairEnd = hasDefault ? args.length - 1 : args.length;
      for (let i = 1; i < pairEnd; i += 2) {
        if (valuesEqualCI(expr, ev(args[i]))) return ev(args[i + 1]);
      }
      return hasDefault ? ev(args[args.length - 1]) : '#N/A';
    };

    F.IFS = (args, ev, ctx) => {
      const toBool = (ctx && ctx.toBool) || fallbackToBool;
      const isErr = (ctx && ctx.isErr) || fallbackIsErr;
      if (args.length < 2 || args.length % 2 !== 0) return '#VALUE!';
      for (let i = 0; i < args.length; i += 2) {
        const cond = ev(args[i]);
        if (isErr(cond)) return cond;
        if (toBool(cond)) return ev(args[i + 1]);
      }
      return '#N/A';
    };

    function evalMultiCriteria(args, ev, ctx, hasValueRange) {
      const matchFn = (ctx && ctx.matchesCriteria) || defaultMatchesCriteria;
      const offset = hasValueRange ? 1 : 0;
      if (args.length < offset + 2 || (args.length - offset) % 2 !== 0) return null;
      const valArr = hasValueRange ? toFlat(ev(args[0])) : null;
      const pairs = [];
      for (let i = offset; i < args.length; i += 2) {
        pairs.push({ range: toFlat(ev(args[i])), crit: ev(args[i + 1]) });
      }
      const len = valArr ? valArr.length : pairs[0].range.length;
      const matched = [];
      for (let idx = 0; idx < len; idx++) {
        let ok = true;
        for (let p = 0; p < pairs.length; p++) {
          if (!matchFn(pairs[p].range[idx], pairs[p].crit)) { ok = false; break; }
        }
        if (ok) matched.push(valArr ? valArr[idx] : 1);
      }
      return matched;
    }

    F.COUNTIFS = (args, ev, ctx) => {
      const matched = evalMultiCriteria(args, ev, ctx, false);
      return matched == null ? '#VALUE!' : matched.length;
    };

    F.SUMIFS = (args, ev, ctx) => {
      const toNum = (ctx && ctx.toNum) || fallbackToNum;
      const matched = evalMultiCriteria(args, ev, ctx, true);
      if (matched == null) return '#VALUE!';
      let sum = 0;
      for (let i = 0; i < matched.length; i++) {
        const n = toNum(matched[i]);
        if (typeof matched[i] === 'number' || (matched[i] !== '' && Number.isFinite(n))) sum += n;
      }
      return sum;
    };

    F.MAXIFS = (args, ev, ctx) => {
      const toNum = (ctx && ctx.toNum) || fallbackToNum;
      const matched = evalMultiCriteria(args, ev, ctx, true);
      if (matched == null) return '#VALUE!';
      let best = -Infinity;
      let found = false;
      for (let i = 0; i < matched.length; i++) {
        if (matched[i] === '' || matched[i] == null) continue;
        const n = toNum(matched[i]);
        if (Number.isFinite(n)) {
          if (n > best) best = n;
          found = true;
        }
      }
      return found ? best : 0;
    };

    F.MINIFS = (args, ev, ctx) => {
      const toNum = (ctx && ctx.toNum) || fallbackToNum;
      const matched = evalMultiCriteria(args, ev, ctx, true);
      if (matched == null) return '#VALUE!';
      let best = Infinity;
      let found = false;
      for (let i = 0; i < matched.length; i++) {
        if (matched[i] === '' || matched[i] == null) continue;
        const n = toNum(matched[i]);
        if (Number.isFinite(n)) {
          if (n < best) best = n;
          found = true;
        }
      }
      return found ? best : 0;
    };

    F.IFNA = (args, ev) => {
      if (args.length < 2) return '#VALUE!';
      const v = ev(args[0]);
      return v === '#N/A' ? ev(args[1]) : v;
    };

    F.EOMONTH = (args, ev) => {
      if (args.length < 2) return '#VALUE!';
      const d = toDateObj(ev(args[0]));
      const months = Math.trunc(Number(ev(args[1])));
      if (!d || Number.isNaN(months)) return '#VALUE!';
      const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months + 1, 0));
      return toSerial(end);
    };

    F.WORKDAY = (args, ev) => {
      if (args.length < 2) return '#VALUE!';
      const start = toDateObj(ev(args[0]));
      const days = Math.trunc(Number(ev(args[1])));
      if (!start || Number.isNaN(days)) return '#VALUE!';
      const holidays = args.length >= 3 ? buildHolidaySet(ev(args[2])) : new Set();
      const cur = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()));
      if (days === 0) return toSerial(cur);
      const step = days > 0 ? 1 : -1;
      let rem = Math.abs(days);
      let guard = 0;
      while (rem > 0 && guard < 100000) {
        cur.setUTCDate(cur.getUTCDate() + step);
        const dow = cur.getUTCDay();
        if (dow !== 0 && dow !== 6 && !holidays.has(dateKeyUTC(cur))) rem--;
        guard++;
      }
      return toSerial(cur);
    };

    F.NETWORKDAYS = (args, ev) => {
      if (args.length < 2) return '#VALUE!';
      const d1 = toDateObj(ev(args[0]));
      const d2 = toDateObj(ev(args[1]));
      if (!d1 || !d2) return '#VALUE!';
      const holidays = args.length >= 3 ? buildHolidaySet(ev(args[2])) : new Set();
      let start = new Date(Date.UTC(d1.getUTCFullYear(), d1.getUTCMonth(), d1.getUTCDate()));
      let end = new Date(Date.UTC(d2.getUTCFullYear(), d2.getUTCMonth(), d2.getUTCDate()));
      let sign = 1;
      if (start > end) {
        sign = -1;
        const tmp = start; start = end; end = tmp;
      }
      let count = 0;
      let guard = 0;
      const cur = new Date(start.getTime());
      while (cur <= end && guard < 100000) {
        const dow = cur.getUTCDay();
        if (dow !== 0 && dow !== 6 && !holidays.has(dateKeyUTC(cur))) count++;
        cur.setUTCDate(cur.getUTCDate() + 1);
        guard++;
      }
      return count * sign;
    };

    F.PMT = (args, ev, ctx) => {
      const toNum = (ctx && ctx.toNum) || fallbackToNum;
      if (args.length < 3) return '#VALUE!';
      const rate = toNum(ev(args[0]));
      const nper = toNum(ev(args[1]));
      const pv = toNum(ev(args[2]));
      const fv = args.length >= 4 ? toNum(ev(args[3])) : 0;
      const type = args.length >= 5 ? toNum(ev(args[4])) : 0;
      if ([rate, nper, pv, fv, type].some((x) => !Number.isFinite(x)) || nper === 0) return '#NUM!';
      if (rate === 0) return -(pv + fv) / nper;
      const factor = Math.pow(1 + rate, nper);
      const pmt = -(rate * (pv * factor + fv)) / ((1 + rate * (type ? 1 : 0)) * (factor - 1));
      return Number.isFinite(pmt) ? pmt : '#NUM!';
    };

    F.NPV = (args, ev, ctx) => {
      const toNum = (ctx && ctx.toNum) || fallbackToNum;
      if (args.length < 2) return '#VALUE!';
      const rate = toNum(ev(args[0]));
      if (!Number.isFinite(rate) || rate === -1) return '#NUM!';
      let npv = 0;
      let period = 1;
      for (let i = 1; i < args.length; i++) {
        const flat = toFlat(ev(args[i]));
        for (let j = 0; j < flat.length; j++) {
          if (flat[j] === '' || flat[j] == null) continue;
          const cf = toNum(flat[j]);
          if (Number.isFinite(cf)) {
            npv += cf / Math.pow(1 + rate, period);
            period++;
          }
        }
      }
      return Number.isFinite(npv) ? npv : '#NUM!';
    };

    F.IRR = (args, ev, ctx) => {
      const toNum = (ctx && ctx.toNum) || fallbackToNum;
      if (args.length < 1) return '#VALUE!';
      const raw = toFlat(ev(args[0]));
      const flows = [];
      for (let i = 0; i < raw.length; i++) {
        if (raw[i] === '' || raw[i] == null) continue;
        const n = toNum(raw[i]);
        if (Number.isFinite(n)) flows.push(n);
      }
      if (flows.length < 2) return '#NUM!';
      let hasPos = false, hasNeg = false;
      for (let i = 0; i < flows.length; i++) {
        if (flows[i] > 0) hasPos = true;
        if (flows[i] < 0) hasNeg = true;
      }
      if (!hasPos || !hasNeg) return '#NUM!';
      let rate = args.length >= 2 ? toNum(ev(args[1])) : 0.1;
      if (!Number.isFinite(rate)) rate = 0.1;
      for (let iter = 0; iter < 120; iter++) {
        let f = 0;
        let df = 0;
        for (let t = 0; t < flows.length; t++) {
          const denom = Math.pow(1 + rate, t);
          if (!Number.isFinite(denom) || denom === 0) break;
          f += flows[t] / denom;
          if (t > 0) df -= (t * flows[t]) / Math.pow(1 + rate, t + 1);
        }
        if (Math.abs(f) < 1e-10) return rate;
        if (Math.abs(df) < 1e-12 || !Number.isFinite(df)) return '#NUM!';
        const next = rate - f / df;
        if (!Number.isFinite(next) || next <= -0.999999) return '#NUM!';
        if (Math.abs(next - rate) < 1e-10) return next;
        rate = next;
      }
      return '#NUM!';
    };

    return F;
  }

  const r1Funcs = createFormulaPack();
  window.__sdsR1SheetFuncs = r1Funcs;
  window.__sdsV6S10Funcs = window.__sdsV6S10Funcs || {};
  for (const [k, fn] of Object.entries(r1Funcs)) { if (k === 'XLOOKUP' && typeof window.__sdsV6S10Funcs.XLOOKUP === 'function') continue; window.__sdsV6S10Funcs[k] = fn; }

  /* --------------------------------------------------------------------------
   * 2. Conditional Formatting Engine & Modal
   *    Types: colorScale, dataBar, topN, bottomN, duplicate
   * -------------------------------------------------------------------------- */
  const COLOR_SCALES = {
    ryg: { label: 'Red – Yellow – Green', low: [248, 113, 113], mid: [253, 224, 71], high: [74, 222, 128] },
    gyr: { label: 'Green – Yellow – Red', low: [74, 222, 128], mid: [253, 224, 71], high: [248, 113, 113] },
    whiteBlue: { label: 'White – Blue', low: [239, 246, 255], mid: [147, 197, 253], high: [37, 99, 235] },
    whiteRed: { label: 'White – Red', low: [254, 242, 242], mid: [252, 165, 165], high: [220, 38, 38] }
  };

  function lerpColor(c1, c2, t) {
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
    return `rgb(${r}, ${g}, ${b})`;
  }

  function ensureCondRules(sh) {
    if (!sh) return [];
    if (!Array.isArray(sh.r1CondRules)) sh.r1CondRules = [];
    return sh.r1CondRules;
  }

  // Per-sheet stat cache invalidates on each cell decoration pass timestamp
  const cfCache = new WeakMap();
  function getRuleStats(sh, rule) {
    const s5 = getS5();
    const st = s5 && s5.getState ? s5.getState() : null;
    const stamp = st ? (st.computedVersion || (sh.updatedAt || 0) + ':' + Object.keys(sh.cells || {}).length) : 0;
    let map = cfCache.get(sh);
    if (!map || map.stamp !== stamp) {
      map = { stamp, rules: new Map() };
      cfCache.set(sh, map);
    }
    const cacheKey = rule.id;
    if (map.rules.has(cacheKey)) return map.rules.get(cacheKey);

    const nums = [];
    const counts = new Map();
    for (let r = rule.r1; r <= rule.r2; r++) {
      for (let c = rule.c1; c <= rule.c2; c++) {
        const v = getComputedCell(sh, r, c);
        if (v === '' || v == null) continue;
        const n = Number(v);
        if (Number.isFinite(n) && typeof v !== 'boolean') nums.push(n);
        const key = String(v).trim().toLowerCase();
        if (key !== '') counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
    const sortedAsc = nums.slice().sort((a, b) => a - b);
    const min = sortedAsc.length ? sortedAsc[0] : 0;
    const max = sortedAsc.length ? sortedAsc[sortedAsc.length - 1] : 0;
    const nParam = Math.max(1, Math.trunc(Number(rule.n) || 5));
    const topThreshold = sortedAsc.length ? sortedAsc[Math.max(0, sortedAsc.length - nParam)] : Infinity;
    const botThreshold = sortedAsc.length ? sortedAsc[Math.min(sortedAsc.length - 1, nParam - 1)] : -Infinity;

    const stats = { min, max, span: max - min, counts, topThreshold, botThreshold, hasNums: sortedAsc.length > 0 };
    map.rules.set(cacheKey, stats);
    return stats;
  }

  function applyCondFormatting(el, sh, r, c, val) {
    const rules = sh && sh.r1CondRules;
    if (!rules || !rules.length || !el) return;
    for (let i = 0; i < rules.length; i++) {
      const rule = rules[i];
      if (r < rule.r1 || r > rule.r2 || c < rule.c1 || c > rule.c2) continue;
      if (val === '' || val == null) continue;
      const stats = getRuleStats(sh, rule);
      const num = Number(val);
      const isNum = typeof val !== 'boolean' && Number.isFinite(num);

      if (rule.type === 'colorScale' && isNum && stats.hasNums) {
        const pal = COLOR_SCALES[rule.palette] || COLOR_SCALES.ryg;
        const t = stats.span === 0 ? 0.5 : Math.max(0, Math.min(1, (num - stats.min) / stats.span));
        const bg = t < 0.5 ? lerpColor(pal.low, pal.mid, t * 2) : lerpColor(pal.mid, pal.high, (t - 0.5) * 2);
        el.style.backgroundColor = bg;
        if (rule.palette === 'whiteBlue' && t > 0.78) el.style.color = '#ffffff';
        else if (rule.palette === 'whiteRed' && t > 0.78) el.style.color = '#ffffff';
      } else if (rule.type === 'dataBar' && isNum && stats.hasNums) {
        const barColor = rule.color || '#60a5fa';
        const pct = stats.span === 0 ? (num > 0 ? 100 : 0) : Math.max(0, Math.min(100, ((num - Math.min(0, stats.min)) / Math.max(1e-9, stats.max - Math.min(0, stats.min))) * 100));
        el.style.backgroundImage = `linear-gradient(90deg, ${barColor}55 ${pct.toFixed(1)}%, transparent ${pct.toFixed(1)}%)`;
      } else if (rule.type === 'topN' && isNum && stats.hasNums) {
        if (num >= stats.topThreshold) {
          el.style.backgroundColor = rule.bg || '#dcfce7';
          el.style.color = rule.fg || '#166534';
          el.style.fontWeight = '700';
        }
      } else if (rule.type === 'bottomN' && isNum && stats.hasNums) {
        if (num <= stats.botThreshold) {
          el.style.backgroundColor = rule.bg || '#fee2e2';
          el.style.color = rule.fg || '#991b1b';
          el.style.fontWeight = '700';
        }
      } else if (rule.type === 'duplicate') {
        const key = String(val).trim().toLowerCase();
        if (key !== '' && (stats.counts.get(key) || 0) > 1) {
          el.style.backgroundColor = rule.bg || '#fef3c7';
          el.style.color = rule.fg || '#92400e';
          el.style.fontWeight = '600';
        }
      }
    }
  }

  let decorateHooked = false;
  function installDecorateHook() {
    if (decorateHooked) return true;
    const s6 = getS6();
    if (!s6 || typeof s6.decorateCell !== 'function') return false;
    const orig = s6.decorateCell;
    s6.decorateCell = function (el, sh, r, c, val, colLeft, rowTop, getColW, getRowH) {
      const res = orig.call(this, el, sh, r, c, val, colLeft, rowTop, getColW, getRowH);
      try { applyCondFormatting(el, sh, r, c, val); } catch (_) {}
      return res;
    };
    decorateHooked = true;
    return true;
  }

  function openCondFormatModal() {
    ensureSheetMode();
    injectStyles();
    installDecorateHook();
    const s5 = getS5();
    const sh = s5 && s5.activeSheet ? s5.activeSheet() : null;
    if (!sh) {
      toast('Open or create a spreadsheet first.');
      return;
    }

    let overlay = document.getElementById(CF_MODAL_ID);
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = CF_MODAL_ID;
      overlay.className = 'r1Sheet_overlay r1Sheet_hidden';
      overlay.innerHTML = `
        <div class="r1Sheet_dialog" role="dialog" aria-modal="true" aria-labelledby="r1Sheet_cfTitle">
          <div class="r1Sheet_header">
            <h2 class="r1Sheet_title" id="r1Sheet_cfTitle">Conditional Formatting</h2>
            <button type="button" class="r1Sheet_btn" id="r1Sheet_cfCloseBtn" aria-label="Close">&times;</button>
          </div>
          <div class="r1Sheet_body">
            <div class="r1Sheet_row">
              <div class="r1Sheet_field">
                <label class="r1Sheet_label" for="r1Sheet_cfRange">Range (A1)</label>
                <input type="text" class="r1Sheet_input" id="r1Sheet_cfRange" placeholder="A1:D10" />
              </div>
              <div class="r1Sheet_field">
                <label class="r1Sheet_label" for="r1Sheet_cfType">Rule Type</label>
                <select class="r1Sheet_select" id="r1Sheet_cfType">
                  <option value="colorScale">Color Scale</option>
                  <option value="dataBar">Data Bars</option>
                  <option value="topN">Top N Values</option>
                  <option value="bottomN">Bottom N Values</option>
                  <option value="duplicate">Duplicate Values</option>
                </select>
              </div>
            </div>
            <div class="r1Sheet_row" id="r1Sheet_cfOptRow">
              <div class="r1Sheet_field" id="r1Sheet_cfPaletteWrap">
                <label class="r1Sheet_label" for="r1Sheet_cfPalette">Color Scale Palette</label>
                <select class="r1Sheet_select" id="r1Sheet_cfPalette">
                  <option value="ryg">Red – Yellow – Green</option>
                  <option value="gyr">Green – Yellow – Red</option>
                  <option value="whiteBlue">White – Blue</option>
                  <option value="whiteRed">White – Red</option>
                </select>
              </div>
              <div class="r1Sheet_field" id="r1Sheet_cfBarColorWrap" style="display:none;">
                <label class="r1Sheet_label" for="r1Sheet_cfBarColor">Bar Color</label>
                <input type="color" class="r1Sheet_input" id="r1Sheet_cfBarColor" value="#3b82f6" />
              </div>
              <div class="r1Sheet_field" id="r1Sheet_cfNWrap" style="display:none;">
                <label class="r1Sheet_label" for="r1Sheet_cfN">N (Count)</label>
                <input type="number" class="r1Sheet_input" id="r1Sheet_cfN" min="1" max="500" value="5" />
              </div>
            </div>
            <div>
              <div class="r1Sheet_label" style="margin-bottom:6px;">Active Rules on This Sheet</div>
              <div class="r1Sheet_ruleList" id="r1Sheet_cfRuleList"></div>
            </div>
          </div>
          <div class="r1Sheet_footer">
            <button type="button" class="r1Sheet_btn r1Sheet_btnDanger" id="r1Sheet_cfClearBtn">Clear All Rules</button>
            <button type="button" class="r1Sheet_btn" id="r1Sheet_cfCancelBtn">Close</button>
            <button type="button" class="r1Sheet_btn r1Sheet_btnPrimary" id="r1Sheet_cfAddBtn">Add Rule</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);

      const close = () => overlay.classList.add('r1Sheet_hidden');
      overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
      document.getElementById('r1Sheet_cfCloseBtn').onclick = close;
      document.getElementById('r1Sheet_cfCancelBtn').onclick = close;

      const typeSel = document.getElementById('r1Sheet_cfType');
      const syncOpt = () => {
        const t = typeSel.value;
        document.getElementById('r1Sheet_cfPaletteWrap').style.display = t === 'colorScale' ? '' : 'none';
        document.getElementById('r1Sheet_cfBarColorWrap').style.display = t === 'dataBar' ? '' : 'none';
        document.getElementById('r1Sheet_cfNWrap').style.display = (t === 'topN' || t === 'bottomN') ? '' : 'none';
      };
      typeSel.onchange = syncOpt;

      document.getElementById('r1Sheet_cfAddBtn').onclick = () => {
        const cur = s5.activeSheet();
        if (!cur) return;
        const bounds = parseRangeA1(document.getElementById('r1Sheet_cfRange').value);
        if (!bounds) { toast('Enter a valid A1 range (e.g. A1:C10).'); return; }
        const t = typeSel.value;
        const rule = {
          id: 'r1cf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          type: t,
          r1: bounds.r1, c1: bounds.c1, r2: bounds.r2, c2: bounds.c2,
          palette: document.getElementById('r1Sheet_cfPalette').value,
          color: document.getElementById('r1Sheet_cfBarColor').value,
          n: Math.max(1, parseInt(document.getElementById('r1Sheet_cfN').value, 10) || 5)
        };
        ensureCondRules(cur).push(rule);
        cfCache.delete(cur);
        s5.scheduleSave?.();
        s5.renderVirtualGrid?.();
        renderRuleList(cur);
        toast('Conditional formatting rule added.');
      };

      document.getElementById('r1Sheet_cfClearBtn').onclick = () => {
        const cur = s5.activeSheet();
        if (!cur) return;
        cur.r1CondRules = [];
        cfCache.delete(cur);
        s5.scheduleSave?.();
        s5.renderVirtualGrid?.();
        renderRuleList(cur);
        toast('Cleared all conditional formatting rules.');
      };
    }

    function renderRuleList(cur) {
      const list = document.getElementById('r1Sheet_cfRuleList');
      const rules = ensureCondRules(cur);
      if (!rules.length) {
        list.innerHTML = '<div class="r1Sheet_note">No rules applied yet.</div>';
        return;
      }
      list.innerHTML = '';
      rules.forEach((rule) => {
        const row = document.createElement('div');
        row.className = 'r1Sheet_ruleItem';
        let desc = rule.type;
        if (rule.type === 'colorScale') desc = `Color Scale (${(COLOR_SCALES[rule.palette] || COLOR_SCALES.ryg).label})`;
        else if (rule.type === 'dataBar') desc = 'Data Bars';
        else if (rule.type === 'topN') desc = `Top ${rule.n}`;
        else if (rule.type === 'bottomN') desc = `Bottom ${rule.n}`;
        else if (rule.type === 'duplicate') desc = 'Duplicate Values';
        const span = document.createElement('span');
        span.textContent = `${formatRangeA1(rule)} — ${desc}`;
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'r1Sheet_btn r1Sheet_btnDanger';
        del.textContent = 'Remove';
        del.onclick = () => {
          cur.r1CondRules = cur.r1CondRules.filter((x) => x.id !== rule.id);
          cfCache.delete(cur);
          s5.scheduleSave?.();
          s5.renderVirtualGrid?.();
          renderRuleList(cur);
        };
        row.appendChild(span);
        row.appendChild(del);
        list.appendChild(row);
      });
    }

    const sel = getSelectionBounds();
    const fallbackBounds = (sel.r1 === sel.r2 && sel.c1 === sel.c2) ? detectUsedBounds(sh) : sel;
    document.getElementById('r1Sheet_cfRange').value = formatRangeA1(fallbackBounds);
    renderRuleList(sh);
    overlay.classList.remove('r1Sheet_hidden');
  }

  /* --------------------------------------------------------------------------
   * 3. Interactive Pivot Table Builder Modal
   * -------------------------------------------------------------------------- */
  function extractTableFromSheet(sh, bounds) {
    const headers = [];
    for (let c = bounds.c1; c <= bounds.c2; c++) {
      const h = String(getComputedCell(sh, bounds.r1, c) ?? '').trim();
      headers.push(h || colLabel(c));
    }
    const rows = [];
    for (let r = bounds.r1 + 1; r <= bounds.r2; r++) {
      const row = [];
      let any = false;
      for (let c = bounds.c1; c <= bounds.c2; c++) {
        const v = getComputedCell(sh, r, c);
        if (v !== '' && v != null) any = true;
        row.push(v);
      }
      if (any) rows.push(row);
    }
    return { headers, rows };
  }

  function aggregateValues(arr, agg) {
    if (!arr.length) return '';
    if (agg === 'COUNT') return arr.length;
    const nums = arr.map((x) => Number(x)).filter((n) => Number.isFinite(n));
    if (!nums.length) return '';
    if (agg === 'SUM') return nums.reduce((a, b) => a + b, 0);
    if (agg === 'AVG') return nums.reduce((a, b) => a + b, 0) / nums.length;
    if (agg === 'MIN') return Math.min(...nums);
    if (agg === 'MAX') return Math.max(...nums);
    return '';
  }

  function buildPivotMatrix(table, rowIdx, colIdx, valIdx, agg) {
    const rowKeys = [];
    const rowSeen = new Set();
    const colKeys = [];
    const colSeen = new Set();
    const buckets = new Map();

    const hasCol = colIdx >= 0;
    for (let i = 0; i < table.rows.length; i++) {
      const rKey = String(table.rows[i][rowIdx] ?? '(blank)') || '(blank)';
      const cKey = hasCol ? (String(table.rows[i][colIdx] ?? '(blank)') || '(blank)') : agg;
      if (!rowSeen.has(rKey)) { rowSeen.add(rKey); rowKeys.push(rKey); }
      if (!colSeen.has(cKey)) { colSeen.add(cKey); colKeys.push(cKey); }
      const bKey = rKey + '\x1f' + cKey;
      if (!buckets.has(bKey)) buckets.set(bKey, []);
      buckets.get(bKey).push(table.rows[i][valIdx]);
    }

    const headerRow = [table.headers[rowIdx] || 'Row'].concat(colKeys);
    if (hasCol) headerRow.push('Grand Total');
    const matrix = [headerRow];

    rowKeys.forEach((rk) => {
      const outRow = [rk];
      const allForRow = [];
      colKeys.forEach((ck) => {
        const vals = buckets.get(rk + '\x1f' + ck) || [];
        allForRow.push(...vals);
        const res = aggregateValues(vals, agg);
        outRow.push(typeof res === 'number' ? Math.round(res * 10000) / 10000 : res);
      });
      if (hasCol) {
        const total = aggregateValues(allForRow, agg);
        outRow.push(typeof total === 'number' ? Math.round(total * 10000) / 10000 : total);
      }
      matrix.push(outRow);
    });

    // Grand total bottom row
    const totalRow = ['Grand Total'];
    colKeys.forEach((ck) => {
      const colVals = [];
      rowKeys.forEach((rk) => {
        const vals = buckets.get(rk + '\x1f' + ck);
        if (vals) colVals.push(...vals);
      });
      const res = aggregateValues(colVals, agg);
      totalRow.push(typeof res === 'number' ? Math.round(res * 10000) / 10000 : res);
    });
    if (hasCol) {
      const allVals = table.rows.map((r) => r[valIdx]);
      const gt = aggregateValues(allVals, agg);
      totalRow.push(typeof gt === 'number' ? Math.round(gt * 10000) / 10000 : gt);
    }
    matrix.push(totalRow);
    return matrix;
  }

  function openPivotModal() {
    ensureSheetMode();
    injectStyles();
    const s5 = getS5();
    const sh = s5 && s5.activeSheet ? s5.activeSheet() : null;
    if (!sh) {
      toast('Open or create a spreadsheet first.');
      return;
    }

    let overlay = document.getElementById(PIVOT_MODAL_ID);
    window.__r1PivotLastMatrix = [];

    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = PIVOT_MODAL_ID;
      overlay.className = 'r1Sheet_overlay r1Sheet_hidden';
      overlay.innerHTML = `
        <div class="r1Sheet_dialog r1Sheet_dialogWide" role="dialog" aria-modal="true" aria-labelledby="r1Sheet_pvTitle">
          <div class="r1Sheet_header">
            <h2 class="r1Sheet_title" id="r1Sheet_pvTitle">Pivot Table Builder</h2>
            <button type="button" class="r1Sheet_btn" id="r1Sheet_pvCloseBtn" aria-label="Close">&times;</button>
          </div>
          <div class="r1Sheet_body">
            <div class="r1Sheet_row">
              <div class="r1Sheet_field">
                <label class="r1Sheet_label" for="r1Sheet_pvRange">Source Range (with headers)</label>
                <input type="text" class="r1Sheet_input" id="r1Sheet_pvRange" placeholder="A1:D20" />
              </div>
              <div class="r1Sheet_field">
                <label class="r1Sheet_label" for="r1Sheet_pvRow">Rows Field</label>
                <select class="r1Sheet_select" id="r1Sheet_pvRow"></select>
              </div>
              <div class="r1Sheet_field">
                <label class="r1Sheet_label" for="r1Sheet_pvCol">Columns Field</label>
                <select class="r1Sheet_select" id="r1Sheet_pvCol"></select>
              </div>
              <div class="r1Sheet_field">
                <label class="r1Sheet_label" for="r1Sheet_pvVal">Values Field</label>
                <select class="r1Sheet_select" id="r1Sheet_pvVal"></select>
              </div>
              <div class="r1Sheet_field">
                <label class="r1Sheet_label" for="r1Sheet_pvAgg">Aggregate</label>
                <select class="r1Sheet_select" id="r1Sheet_pvAgg">
                  <option value="SUM">SUM</option>
                  <option value="AVG">AVG</option>
                  <option value="COUNT">COUNT</option>
                  <option value="MIN">MIN</option>
                  <option value="MAX">MAX</option>
                </select>
              </div>
            </div>
            <div class="r1Sheet_note" id="r1Sheet_pvMeta"></div>
            <div class="r1Sheet_previewWrap" id="r1Sheet_pvPreview"></div>
          </div>
          <div class="r1Sheet_footer">
            <button type="button" class="r1Sheet_btn" id="r1Sheet_pvCancelBtn">Close</button>
            <button type="button" class="r1Sheet_btn" id="r1Sheet_pvExportCsvBtn">Export CSV</button>
            <button type="button" class="r1Sheet_btn r1Sheet_btnPrimary" id="r1Sheet_pvInsertBtn">Insert as New Sheet</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);

      const close = () => overlay.classList.add('r1Sheet_hidden');
      overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
      document.getElementById('r1Sheet_pvCloseBtn').onclick = close;
      document.getElementById('r1Sheet_pvCancelBtn').onclick = close;

      document.getElementById('r1Sheet_pvExportCsvBtn').onclick = () => {
        if (!window.__r1PivotLastMatrix.length) { toast('No pivot data to export.'); return; }
        const csv = '\uFEFF' + window.__r1PivotLastMatrix.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
        const fname = 'pivot-table.csv';
        if (window.SDSExport && typeof window.SDSExport.download === 'function') {
          window.SDSExport.download(csv, fname, 'text/csv;charset=utf-8');
        }
        toast('Exported ' + fname);
      };

      document.getElementById('r1Sheet_pvInsertBtn').onclick = () => {
        const wb = s5.activeWb ? s5.activeWb() : null;
        if (!wb || !window.__r1PivotLastMatrix.length) { toast('No pivot data to insert.'); return; }
        const cells = {};
        window.__r1PivotLastMatrix.forEach((row, r) => {
          row.forEach((val, c) => {
            if (val === '' || val == null) return;
            cells[s5.cellKey ? s5.cellKey(r, c) : `${r},${c}`] = val;
          });
        });
        const newName = 'Pivot_' + (wb.sheets.length + 1);
        const newSh = s5.makeSheet(newName, cells);
        wb.sheets.push(newSh);
        wb.activeSheetId = newSh.id;
        s5.scheduleSave?.();
        s5.renderWorkbookControls?.();
        s5.recalcAndRender?.();
        close();
        toast('Inserted pivot table in sheet "' + newName + '".');
      };
    }

    function populateFields() {
      const cur = s5.activeSheet();
      const bounds = parseRangeA1(document.getElementById('r1Sheet_pvRange').value);
      const pvRow = document.getElementById('r1Sheet_pvRow');
      const pvCol = document.getElementById('r1Sheet_pvCol');
      const pvVal = document.getElementById('r1Sheet_pvVal');
      if (!cur || !bounds || bounds.r2 <= bounds.r1) {
        document.getElementById('r1Sheet_pvPreview').innerHTML = '<div style="padding:12px;" class="r1Sheet_note">Select a range with at least a header row and 1 data row.</div>';
        document.getElementById('r1Sheet_pvMeta').textContent = '';
        window.__r1PivotLastMatrix = [];
        return;
      }
      const table = extractTableFromSheet(cur, bounds);
      const prevRow = pvRow.value;
      const prevCol = pvCol.value;
      const prevVal = pvVal.value;

      pvRow.innerHTML = '';
      pvCol.innerHTML = '<option value="-1">(None)</option>';
      pvVal.innerHTML = '';

      table.headers.forEach((h, idx) => {
        const o1 = document.createElement('option');
        o1.value = String(idx); o1.textContent = h;
        pvRow.appendChild(o1);

        const o2 = document.createElement('option');
        o2.value = String(idx); o2.textContent = h;
        pvCol.appendChild(o2);

        const o3 = document.createElement('option');
        o3.value = String(idx); o3.textContent = h;
        pvVal.appendChild(o3);
      });

      if (prevRow && Number(prevRow) < table.headers.length) pvRow.value = prevRow;
      else pvRow.value = '0';

      if (prevCol && Number(prevCol) < table.headers.length) pvCol.value = prevCol;
      else pvCol.value = '-1';

      if (prevVal && Number(prevVal) < table.headers.length) pvVal.value = prevVal;
      else pvVal.value = String(Math.max(0, table.headers.length - 1));

      renderPreview(table);
    }

    function renderPreview(tableArg) {
      const cur = s5.activeSheet();
      const bounds = parseRangeA1(document.getElementById('r1Sheet_pvRange').value);
      if (!cur || !bounds) return;
      const table = tableArg || extractTableFromSheet(cur, bounds);
      const rowIdx = Math.max(0, Number(document.getElementById('r1Sheet_pvRow').value) || 0);
      const colIdx = Number(document.getElementById('r1Sheet_pvCol').value);
      const valIdx = Math.max(0, Number(document.getElementById('r1Sheet_pvVal').value) || 0);
      const agg = document.getElementById('r1Sheet_pvAgg').value || 'SUM';

      window.__r1PivotLastMatrix = buildPivotMatrix(table, rowIdx, Number.isFinite(colIdx) ? colIdx : -1, valIdx, agg);
      document.getElementById('r1Sheet_pvMeta').textContent = `${table.rows.length} source rows • ${window.__r1PivotLastMatrix.length - 1} summary rows • ${agg}(${table.headers[valIdx] || ''})`;

      const tbl = document.createElement('table');
      tbl.className = 'r1Sheet_table';
      const thead = document.createElement('thead');
      const hr = document.createElement('tr');
      window.__r1PivotLastMatrix[0].forEach((h) => {
        const th = document.createElement('th');
        th.textContent = String(h);
        hr.appendChild(th);
      });
      thead.appendChild(hr);
      tbl.appendChild(thead);

      const tbody = document.createElement('tbody');
      for (let r = 1; r < window.__r1PivotLastMatrix.length; r++) {
        const tr = document.createElement('tr');
        window.__r1PivotLastMatrix[r].forEach((v, c) => {
          const td = document.createElement('td');
          if (c > 0 && typeof v === 'number') {
            td.className = 'r1Sheet_num';
            td.textContent = v.toLocaleString(undefined, { maximumFractionDigits: 4 });
          } else {
            td.textContent = v == null ? '' : String(v);
          }
          if (r === window.__r1PivotLastMatrix.length - 1) td.style.fontWeight = '700';
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      }
      tbl.appendChild(tbody);
      const wrap = document.getElementById('r1Sheet_pvPreview');
      wrap.innerHTML = '';
      wrap.appendChild(tbl);
    }

    document.getElementById('r1Sheet_pvRange').onchange = populateFields;
    document.getElementById('r1Sheet_pvRow').onchange = () => renderPreview();
    document.getElementById('r1Sheet_pvCol').onchange = () => renderPreview();
    document.getElementById('r1Sheet_pvVal').onchange = () => renderPreview();
    document.getElementById('r1Sheet_pvAgg').onchange = () => renderPreview();

    const sel = getSelectionBounds();
    const bounds = (sel.r2 > sel.r1 && sel.c2 > sel.c1) ? sel : detectUsedBounds(sh);
    document.getElementById('r1Sheet_pvRange').value = formatRangeA1(bounds);
    populateFields();
    overlay.classList.remove('r1Sheet_hidden');
  }

  /* --------------------------------------------------------------------------
   * 4. Patched SheetJS 0.20.3 Multi-Sheet .xlsx Import / Export
   * -------------------------------------------------------------------------- */
  async function loadXlsx() {
    if (!window.SDSCdn || typeof window.SDSCdn.load !== 'function') {
      throw new Error('SDSCdn loader not available.');
    }
    const lib = await window.SDSCdn.load('xlsx');
    if (!lib || !lib.utils) throw new Error('SheetJS 0.20.3 failed to initialize.');
    return lib;
  }

  async function exportMultiSheetXlsx() {
    ensureSheetMode();
    const s5 = getS5();
    const wb = s5 && s5.activeWb ? s5.activeWb() : null;
    if (!wb || !Array.isArray(wb.sheets) || !wb.sheets.length) {
      toast('No active workbook to export.');
      return false;
    }
    toast('Loading SheetJS 0.20.3...');
    let XLSX;
    try {
      XLSX = await loadXlsx();
    } catch (err) {
      toast('Could not load SheetJS 0.20.3: ' + (err && err.message ? err.message : 'offline'));
      return false;
    }

    const outWb = XLSX.utils.book_new();
    const usedNames = new Set();

    wb.sheets.forEach((sh, idx) => {
      const bounds = detectUsedBounds(sh);
      const ws = {};
      if (!bounds.empty) {
        const keys = Object.keys(sh.cells || {});
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i];
          const [rStr, cStr] = k.split(',');
          const r = Number(rStr);
          const c = Number(cStr);
          if (Number.isNaN(r) || Number.isNaN(c)) continue;
          const raw = sh.cells[k];
          if (raw == null || raw === '') continue;
          const addr = XLSX.utils.encode_cell({ r, c });
          if (typeof raw === 'string' && raw.startsWith('=')) {
            const comp = getComputedCell(sh, r, c);
            const cell = { f: raw.slice(1) };
            if (typeof comp === 'number' && Number.isFinite(comp)) { cell.t = 'n'; cell.v = comp; }
            else if (typeof comp === 'boolean') { cell.t = 'b'; cell.v = comp; }
            else { cell.t = 's'; cell.v = String(comp ?? ''); }
            ws[addr] = cell;
          } else if (typeof raw === 'number' && Number.isFinite(raw)) {
            ws[addr] = { t: 'n', v: raw };
          } else if (typeof raw === 'boolean') {
            ws[addr] = { t: 'b', v: raw };
          } else {
            ws[addr] = { t: 's', v: String(raw) };
          }
        }
        ws['!ref'] = XLSX.utils.encode_range({ s: { r: bounds.r1, c: bounds.c1 }, e: { r: bounds.r2, c: bounds.c2 } });
      } else {
        ws['!ref'] = 'A1:A1';
      }

      // Preserve column widths if set
      if (sh.colWidths && typeof sh.colWidths === 'object') {
        const colsMeta = [];
        Object.keys(sh.colWidths).forEach((ci) => {
          const px = Number(sh.colWidths[ci]);
          if (Number.isFinite(px) && px > 0) colsMeta[Number(ci)] = { wpx: px };
        });
        if (colsMeta.length) ws['!cols'] = colsMeta;
      }

      let safeName = String(sh.name || ('Sheet' + (idx + 1))).replace(/[\\/?*[\]:]/g, '_').slice(0, 31) || ('Sheet' + (idx + 1));
      let uniqueName = safeName;
      let suffix = 2;
      while (usedNames.has(uniqueName.toLowerCase())) {
        const tail = '_' + suffix++;
        uniqueName = safeName.slice(0, 31 - tail.length) + tail;
      }
      usedNames.add(uniqueName.toLowerCase());
      XLSX.utils.book_append_sheet(outWb, ws, uniqueName);
    });

    const bytes = XLSX.write(outWb, { bookType: 'xlsx', type: 'array' });
    const base = String(wb.name || 'workbook').replace(/\.xlsx$/i, '');
    const filename = base + '.xlsx';
    const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    if (window.SDSExport && typeof window.SDSExport.download === 'function') {
      window.SDSExport.download(new Uint8Array(bytes), filename, mime);
      toast(`Exported ${wb.sheets.length} sheet(s) to ${filename}`);
      return true;
    }
    toast('SDSExport.download() unavailable.');
    return false;
  }

  async function importMultiSheetXlsxFile(file) {
    if (!file) return false;
    ensureSheetMode();
    const s5 = getS5();
    if (!s5 || !s5.activeWb) {
      toast('Sheet Studio is not ready.');
      return false;
    }
    toast('Loading SheetJS 0.20.3...');
    let XLSX;
    try {
      XLSX = await loadXlsx();
    } catch (err) {
      toast('Could not load SheetJS 0.20.3: ' + (err && err.message ? err.message : 'offline'));
      return false;
    }

    const buf = await file.arrayBuffer();
    const parsed = XLSX.read(buf, { type: 'array', cellFormula: true });
    if (!parsed || !Array.isArray(parsed.SheetNames) || !parsed.SheetNames.length) {
      toast('No worksheets found in file.');
      return false;
    }

    const wb = s5.activeWb();
    const importedSheets = [];
    parsed.SheetNames.forEach((shName) => {
      const ws = parsed.Sheets[shName];
      if (!ws) return;
      const cells = {};
      Object.keys(ws).forEach((addr) => {
        if (addr[0] === '!') return;
        const cell = ws[addr];
        if (!cell) return;
        const pos = XLSX.utils.decode_cell(addr);
        const k = s5.cellKey ? s5.cellKey(pos.r, pos.c) : `${pos.r},${pos.c}`;
        if (cell.f) cells[k] = '=' + cell.f;
        else if (cell.v != null) cells[k] = cell.v;
      });
      const newSh = s5.makeSheet(shName, cells);
      importedSheets.push(newSh);
    });

    if (!importedSheets.length) {
      toast('Workbook had no readable cells.');
      return false;
    }

    if (wb) {
      importedSheets.forEach((sh) => wb.sheets.push(sh));
      wb.activeSheetId = importedSheets[0].id;
      wb.updatedAt = Date.now();
    }
    s5.scheduleSave?.();
    s5.renderWorkbookControls?.();
    s5.recalcAndRender?.();
    toast(`Imported ${importedSheets.length} sheet(s) from ${file.name}`);
    return true;
  }

  function promptXlsxImport() {
    ensureSheetMode();
    let input = document.getElementById(XLSX_INPUT_ID);
    if (!input) {
      input = document.createElement('input');
      input.type = 'file';
      input.id = XLSX_INPUT_ID;
      input.accept = '.xlsx,.xls,.csv';
      input.style.display = 'none';
      input.addEventListener('change', async () => {
        const file = input.files && input.files[0];
        input.value = '';
        if (file) await importMultiSheetXlsxFile(file);
      });
      document.body.appendChild(input);
    }
    input.click();
  }

  /* --------------------------------------------------------------------------
   * 5. Freeze Panes Toggle (Top Row / First Column)
   * -------------------------------------------------------------------------- */
  function toggleFreezeRow() {
    ensureSheetMode();
    const s5 = getS5();
    const sh = s5 && s5.activeSheet ? s5.activeSheet() : null;
    if (!sh) { toast('No active sheet.'); return false; }
    sh.freezeRow = !sh.freezeRow;
    s5.scheduleSave?.();
    s5.recalcAndRender?.();
    toast(sh.freezeRow ? 'Top row frozen.' : 'Top row unfrozen.');
    return sh.freezeRow;
  }

  function toggleFreezeCol() {
    ensureSheetMode();
    const s5 = getS5();
    const sh = s5 && s5.activeSheet ? s5.activeSheet() : null;
    if (!sh) { toast('No active sheet.'); return false; }
    sh.freezeCol = !sh.freezeCol;
    s5.scheduleSave?.();
    s5.recalcAndRender?.();
    toast(sh.freezeCol ? 'First column frozen.' : 'First column unfrozen.');
    return sh.freezeCol;
  }

  /* --------------------------------------------------------------------------
   * 6. Register Commands + Init
   * -------------------------------------------------------------------------- */
  const COMMANDS = [
    {
      id: 'sheet:r1:conditional-format',
      label: 'Sheet: Conditional Formatting (Color Scale / Bars / Top N / Duplicates)',
      category: 'Sheet Pro',
      module: 'sheet',
      keywords: 'conditional format color scale data bar top bottom duplicate highlight',
      run: openCondFormatModal
    },
    {
      id: 'sheet:r1:pivot-builder',
      label: 'Sheet: Pivot Table Builder (Live Preview / CSV / Insert)',
      category: 'Sheet Pro',
      module: 'sheet',
      keywords: 'pivot table summarize group sum avg count min max csv',
      run: openPivotModal
    },
    {
      id: 'sheet:r1:xlsx-export',
      label: 'Sheet: Export Multi-Sheet .xlsx (SheetJS 0.20.3)',
      category: 'Sheet Pro',
      module: 'sheet',
      keywords: 'export excel xlsx sheetjs workbook multi sheet',
      run: exportMultiSheetXlsx
    },
    {
      id: 'sheet:r1:xlsx-import',
      label: 'Sheet: Import Multi-Sheet .xlsx (SheetJS 0.20.3)',
      category: 'Sheet Pro',
      module: 'sheet',
      keywords: 'import excel xlsx sheetjs workbook multi sheet open',
      run: promptXlsxImport
    },
    {
      id: 'sheet:r1:freeze-top-row',
      label: 'Sheet: Toggle Freeze Top Row',
      category: 'Sheet Pro',
      module: 'sheet',
      keywords: 'freeze panes top row header lock',
      run: toggleFreezeRow
    },
    {
      id: 'sheet:r1:freeze-first-col',
      label: 'Sheet: Toggle Freeze First Column',
      category: 'Sheet Pro',
      module: 'sheet',
      keywords: 'freeze panes first column lock',
      run: toggleFreezeCol
    }
  ];

  function registerCommands() {
    if (window.SDSCmd && typeof window.SDSCmd.registerMany === 'function') {
      window.SDSCmd.registerMany(COMMANDS);
    }
  }

  function init() {
    injectStyles();
    installDecorateHook();
    registerCommands();
    if (!decorateHooked) {
      let tries = 0;
      const timer = setInterval(() => {
        tries++;
        if (installDecorateHook() || tries > 40) clearInterval(timer);
      }, 250);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  window.__sdsR1SheetPro = {
    version: 'v9.0-r2-sheet-pro',
    formulaNames: Object.keys(r1Funcs),
    formulas: r1Funcs,
    commands: COMMANDS.map((c) => c.id),
    openCondFormatModal,
    openPivotModal,
    exportMultiSheetXlsx,
    importMultiSheetXlsxFile,
    promptXlsxImport,
    toggleFreezeRow,
    toggleFreezeCol,
    applyCondFormatting
  };
})();
;

/* === Wave 2 Parity Upgrade (v9.0-r4): r2_02_sheet_whatif_solver.js === */
;
/* === SDS PDF Studio v9.0-r4 — r2_02_sheet_whatif_solver.js ===
 * Wave 2 Sheet Pro features:
 *   1. Goal Seek & 1-Variable What-If Sensitivity Table (Secant / Bisection solver + trace)
 *   2. Data Validation Rules Manager (Dropdown, Whole, Decimal, Date Range, Custom Rule)
 *   3. Named Ranges Manager (Create / Edit / Delete persisted on workbook/SDSStore)
 *   4. In-Cell SVG Sparklines Generator (Line, Column, Win/Loss) + Remove Duplicates & Text-to-Columns
 *
 * Exposes: window.__sdsR2SheetSolver
 * Commands: Registered via window.SDSCmd.registerMany(...) with module: 'sheet'
 */
(function () {
  'use strict';

  if (window.__sdsR2SheetSolver && window.__sdsR2SheetSolver.__initialized) return;

  const STORAGE_KEYS = {
    rules: 'sds_r2_sheet_validation_rules_v1',
    ranges: 'sds_r2_sheet_named_ranges_v1'
  };

  const MODAL_ID = 'r2Sheet_modalBackdrop';
  const STYLE_ID = 'r2Sheet_styles';
  const TOAST_ID = 'r2Sheet_toast';

  let activeTab = 'goalseek';
  let lastGoalSeekTrace = [];
  let lastSensitivityRows = [];
  let lastSparklineSvg = '';
  let lastDedupOutput = '';
  let lastT2cOutput = '';
  let editingRuleId = null;
  let editingRangeId = null;
  let pendingDeleteRuleId = null;
  let pendingDeleteRangeId = null;

  /* ---------------- Utilities ---------------- */

  function esc(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function makeId(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function numFmt(n, digits) {
    if (typeof n !== 'number' || !Number.isFinite(n)) return 'NaN';
    const d = typeof digits === 'number' ? digits : 6;
    const rounded = Number(n.toFixed(d));
    return Object.is(rounded, -0) ? '0' : String(rounded);
  }

  function downloadFile(data, filename, mime) {
    if (window.SDSExport && typeof window.SDSExport.download === 'function') {
      return window.SDSExport.download(data, filename, mime);
    }
    if (typeof window.__sdsSafeDownload === 'function') {
      return window.__sdsSafeDownload(data, filename, mime);
    }
    try {
      const blob = data instanceof Blob ? data : new Blob([String(data ?? '')], { type: mime || 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'export.txt';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { try { a.remove(); } catch (_) {} }, 1200);
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 45000);
      return true;
    } catch (_) {
      return false;
    }
  }

  async function copyText(text) {
    const str = String(text ?? '');
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(str);
        showToast('Copied to clipboard', 'ok');
        return true;
      } catch (_) {}
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.setAttribute('readonly', 'readonly');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      showToast(ok ? 'Copied to clipboard' : 'Copy failed — select text manually', ok ? 'ok' : 'warn');
      return ok;
    } catch (_) {
      showToast('Copy failed — select text manually', 'warn');
      return false;
    }
  }

  let toastTimer = null;
  function showToast(msg, kind) {
    const el = document.getElementById(TOAST_ID);
    if (!el) return;
    el.textContent = String(msg || '');
    el.className = 'r2Sheet-toast r2Sheet-toast-' + (kind || 'info') + ' r2Sheet-show';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove('r2Sheet-show');
    }, 2800);
  }

  /* ---------------- Workbook / Store Bridge ---------------- */

  function getSheetBridge() {
    return window.__sdsV6S5 || null;
  }

  function readCellFromBridge(ref) {
    const b = getSheetBridge();
    if (!b || !ref) return null;
    try {
      const sh = typeof b.activeSheet === 'function' ? b.activeSheet() : null;
      const st = typeof b.getState === 'function' ? b.getState() : null;
      const key = String(ref).trim().toUpperCase();
      if (sh && st && st.computed && st.computed[sh.id] && Object.prototype.hasOwnProperty.call(st.computed[sh.id], key)) {
        const cv = st.computed[sh.id][key];
        if (cv !== undefined && cv !== null && cv !== '') return cv;
      }
      if (sh && sh.cells && Object.prototype.hasOwnProperty.call(sh.cells, key)) {
        const rv = sh.cells[key];
        if (rv !== undefined && rv !== null && rv !== '') return rv;
      }
    } catch (_) {}
    return null;
  }

  function writeCellToBridge(ref, val) {
    const b = getSheetBridge();
    if (!b || !ref) return false;
    try {
      const key = String(ref).trim().toUpperCase();
      if (!/^[A-Z]{1,3}[1-9][0-9]*$/.test(key)) return false;
      if (typeof b.setCellValue === 'function') {
        b.setCellValue(key, String(val));
        if (typeof b.recalcAndRender === 'function') b.recalcAndRender();
        if (typeof b.scheduleSave === 'function') b.scheduleSave();
        return true;
      }
    } catch (_) {}
    return false;
  }

  function readRangeNumbersFromBridge(rangeStr) {
    const b = getSheetBridge();
    if (!b || !rangeStr) return null;
    try {
      const sh = typeof b.activeSheet === 'function' ? b.activeSheet() : null;
      const st = typeof b.getState === 'function' ? b.getState() : null;
      if (!sh || typeof b.parseCellRef !== 'function' || typeof b.cellKey !== 'function') return null;
      const parts = String(rangeStr).trim().toUpperCase().split(':');
      const p1 = b.parseCellRef(parts[0]);
      const p2 = parts[1] ? b.parseCellRef(parts[1]) : p1;
      if (!p1 || !p2) return null;
      const r1 = Math.min(p1.r, p2.r), r2 = Math.max(p1.r, p2.r);
      const c1 = Math.min(p1.c, p2.c), c2 = Math.max(p1.c, p2.c);
      const comp = (st && st.computed && st.computed[sh.id]) || {};
      const flat = [];
      for (let r = r1; r <= r2; r++) {
        for (let c = c1; c <= c2; c++) {
          const k = b.cellKey(r, c);
          const raw = Object.prototype.hasOwnProperty.call(comp, k) ? comp[k] : (sh.cells ? sh.cells[k] : undefined);
          const n = parseFloat(raw);
          if (Number.isFinite(n)) flat.push(n);
        }
      }
      if (flat.length) return flat;
    } catch (_) {}
    return null;
  }

  function readStore(key, fallback) {
    const b = getSheetBridge();
    const wb = b && typeof b.activeWb === 'function' ? b.activeWb() : null;
    if (wb && typeof wb === 'object' && wb[key] !== undefined) {
      return wb[key];
    }
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return fallback;
  }

  function writeStore(key, value) {
    let saved = false;
    try {
      if (window.SDSStore && typeof window.SDSStore.put === 'function') {
        Promise.resolve(window.SDSStore.put('meta', { key, value, updatedAt: Date.now() })).catch(() => {});
        saved = true;
      }
    } catch (_) {}
    const b = getSheetBridge();
    const wb = b && typeof b.activeWb === 'function' ? b.activeWb() : null;
    if (wb && typeof wb === 'object') {
      try {
        wb[key] = value;
        if (key === STORAGE_KEYS.ranges) wb.namedRanges = value;
        if (key === STORAGE_KEYS.rules) wb.dataValidations = value;
        if (typeof b.scheduleSave === 'function') b.scheduleSave();
        saved = true;
      } catch (_) {}
    }
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      saved = true;
    } catch (_) {}
    if (window.SDSBus && typeof window.SDSBus.emit === 'function') {
      window.SDSBus.emit('sheet:pro:updated', { key, count: Array.isArray(value) ? value.length : 0 });
    }
    return saved;
  }

  function getValidationRules() {
    const arr = readStore(STORAGE_KEYS.rules, []);
    return Array.isArray(arr) ? arr : [];
  }

  function saveValidationRules(arr) {
    return writeStore(STORAGE_KEYS.rules, Array.isArray(arr) ? arr : []);
  }

  function getNamedRanges() {
    const arr = readStore(STORAGE_KEYS.ranges, []);
    return Array.isArray(arr) ? arr : [];
  }

  function saveNamedRanges(arr) {
    return writeStore(STORAGE_KEYS.ranges, Array.isArray(arr) ? arr : []);
  }

  /* ---------------- Safe Expression Evaluator (No eval / Function) ---------------- */

  const MATH_FUNCS = {
    abs: (a) => Math.abs(a),
    sqrt: (a) => Math.sqrt(a),
    sin: (a) => Math.sin(a),
    cos: (a) => Math.cos(a),
    tan: (a) => Math.tan(a),
    asin: (a) => Math.asin(a),
    acos: (a) => Math.acos(a),
    atan: (a) => Math.atan(a),
    exp: (a) => Math.exp(a),
    ln: (a) => Math.log(a),
    log: (a, base) => base !== undefined ? Math.log(a) / Math.log(base) : Math.log10(a),
    log10: (a) => Math.log10(a),
    round: (a, d) => {
      const f = Math.pow(10, d || 0);
      return Math.round(a * f) / f;
    },
    floor: (a) => Math.floor(a),
    ceil: (a) => Math.ceil(a),
    pow: (a, b) => Math.pow(a, b),
    min: (...args) => Math.min(...args),
    max: (...args) => Math.max(...args),
    avg: (...args) => args.length ? args.reduce((s, v) => s + v, 0) / args.length : 0,
    sum: (...args) => args.reduce((s, v) => s + v, 0),
    if: (cond, t, f) => (cond ? t : f),
    fv: (rate, nper, pmt, pv) => {
      const p0 = pv || 0;
      if (rate === 0) return -(p0 + pmt * nper);
      const factor = Math.pow(1 + rate, nper);
      return -(p0 * factor + pmt * ((factor - 1) / rate));
    },
    pv: (rate, nper, pmt, fv) => {
      const f0 = fv || 0;
      if (rate === 0) return -(f0 + pmt * nper);
      const factor = Math.pow(1 + rate, nper);
      return -(f0 + pmt * ((factor - 1) / rate)) / factor;
    },
    pmt: (rate, nper, pv, fv) => {
      const f0 = fv || 0;
      if (rate === 0) return -(pv + f0) / nper;
      const factor = Math.pow(1 + rate, nper);
      return -(pv * factor + f0) * (rate / (factor - 1));
    }
  };

  function tokenizeExpr(raw) {
    const s = String(raw || '').trim().replace(/^=/, '');
    const tokens = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9.]/.test(ch)) {
        let num = '';
        while (i < s.length && /[0-9.]/.test(s[i])) num += s[i++];
        if (i < s.length && (s[i] === 'e' || s[i] === 'E')) {
          num += s[i++];
          if (i < s.length && (s[i] === '+' || s[i] === '-')) num += s[i++];
          while (i < s.length && /[0-9]/.test(s[i])) num += s[i++];
        }
        const n = parseFloat(num);
        if (!Number.isFinite(n)) throw new Error('Invalid number: ' + num);
        tokens.push({ t: 'num', v: n });
        continue;
      }
      if (/[a-zA-Z_$]/.test(ch)) {
        let id = '';
        while (i < s.length && /[a-zA-Z0-9_$]/.test(s[i])) id += s[i++];
        tokens.push({ t: 'id', v: id });
        continue;
      }
      const two = s.slice(i, i + 2);
      if (two === '<=' || two === '>=' || two === '==' || two === '!=' || two === '<>') {
        tokens.push({ t: 'op', v: two });
        i += 2;
        continue;
      }
      if ('+-*/^%(),<>='.indexOf(ch) !== -1) {
        tokens.push({ t: ch === '(' || ch === ')' || ch === ',' ? ch : 'op', v: ch });
        i++;
        continue;
      }
      throw new Error('Unexpected character: ' + ch);
    }
    return tokens;
  }

  function evaluateExpr(raw, vars) {
    const tokens = tokenizeExpr(raw);
    if (!tokens.length) throw new Error('Expression is empty');
    const env = Object.create(null);
    env.pi = Math.PI;
    env.e = Math.E;
    if (vars && typeof vars === 'object') {
      Object.keys(vars).forEach((k) => {
        env[k.toLowerCase()] = vars[k];
      });
    }

    let pos = 0;
    const peek = () => tokens[pos] || null;
    const consume = () => tokens[pos++];

    function parseComparison() {
      let left = parseAddSub();
      while (peek() && peek().t === 'op' && ['<', '>', '<=', '>=', '==', '!=', '<>', '='].includes(peek().v)) {
        const op = consume().v;
        const right = parseAddSub();
        if (op === '<') left = left < right ? 1 : 0;
        else if (op === '>') left = left > right ? 1 : 0;
        else if (op === '<=') left = left <= right ? 1 : 0;
        else if (op === '>=') left = left >= right ? 1 : 0;
        else if (op === '==' || op === '=') left = Math.abs(left - right) < 1e-12 ? 1 : 0;
        else left = Math.abs(left - right) >= 1e-12 ? 1 : 0;
      }
      return left;
    }

    function parseAddSub() {
      let left = parseMulDiv();
      while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        const op = consume().v;
        const right = parseMulDiv();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseMulDiv() {
      let left = parsePower();
      while (peek() && peek().t === 'op' && (peek().v === '*' || peek().v === '/' || peek().v === '%')) {
        const op = consume().v;
        const right = parsePower();
        if (op === '*') left *= right;
        else if (op === '/') left = left / right;
        else left = left % right;
      }
      return left;
    }

    function parsePower() {
      let left = parseUnary();
      if (peek() && peek().t === 'op' && peek().v === '^') {
        consume();
        const right = parsePower();
        left = Math.pow(left, right);
      }
      return left;
    }

    function parseUnary() {
      if (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        const op = consume().v;
        const v = parseUnary();
        return op === '-' ? -v : v;
      }
      return parsePrimary();
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error('Unexpected end of expression');
      if (tok.t === 'num') {
        consume();
        return tok.v;
      }
      if (tok.t === '(') {
        consume();
        const val = parseComparison();
        if (!peek() || peek().t !== ')') throw new Error('Missing closing parenthesis');
        consume();
        return val;
      }
      if (tok.t === 'id') {
        consume();
        const nameLower = tok.v.toLowerCase();
        if (peek() && peek().t === '(') {
          consume();
          const args = [];
          if (!peek() || peek().t !== ')') {
            args.push(parseComparison());
            while (peek() && peek().t === ',') {
              consume();
              args.push(parseComparison());
            }
          }
          if (!peek() || peek().t !== ')') throw new Error('Missing ) for function ' + tok.v);
          consume();
          const fn = MATH_FUNCS[nameLower];
          if (!fn) throw new Error('Unknown function: ' + tok.v);
          return fn(...args);
        }
        if (Object.prototype.hasOwnProperty.call(env, nameLower)) {
          return Number(env[nameLower]);
        }
        const cellVal = readCellFromBridge(tok.v.replace(/\$/g, ''));
        if (cellVal !== null) {
          const parsed = parseFloat(cellVal);
          if (Number.isFinite(parsed)) return parsed;
        }
        throw new Error('Unknown variable or cell: ' + tok.v);
      }
      throw new Error('Unexpected token: ' + tok.v);
    }

    const result = parseComparison();
    if (pos < tokens.length) throw new Error('Unexpected trailing token: ' + tokens[pos].v);
    if (!Number.isFinite(result)) throw new Error('Expression evaluated to non-finite value');
    return result;
  }

  /* ---------------- 1. Goal Seek & Sensitivity Solver ---------------- */

  function solveGoalSeek(opts) {
    const expr = String(opts.expr || '').trim();
    const varName = String(opts.varName || 'x').trim() || 'x';
    const target = Number(opts.target);
    const x0Init = Number(opts.guess ?? 1);
    const loInit = opts.lo !== undefined && opts.lo !== '' ? Number(opts.lo) : null;
    const hiInit = opts.hi !== undefined && opts.hi !== '' ? Number(opts.hi) : null;
    const tol = Math.max(1e-12, Number(opts.tol) || 1e-6);
    const maxIter = Math.min(200, Math.max(5, parseInt(opts.maxIter, 10) || 40));
    const method = opts.method || 'auto';

    if (!expr) return { ok: false, error: 'Enter a target expression or formula.', trace: [] };
    if (!Number.isFinite(target)) return { ok: false, error: 'Target value must be a number.', trace: [] };

    const evalF = (x) => {
      const vars = {};
      vars[varName] = x;
      const val = evaluateExpr(expr, vars);
      return { val, err: val - target };
    };

    const trace = [];
    let converged = false;
    let solution = NaN;
    let finalVal = NaN;
    let finalErr = NaN;
    let usedMethod = method;

    function runSecant() {
      let x0 = Number.isFinite(x0Init) ? x0Init : 1;
      let x1 = x0 === 0 ? 0.1 : x0 * 1.05;
      let r0, r1;
      try {
        r0 = evalF(x0);
        r1 = evalF(x1);
      } catch (e) {
        return { ok: false, error: e.message };
      }
      trace.push({ iter: 0, x: x0, fx: r0.val, err: r0.err, method: 'Secant' });
      if (Math.abs(r0.err) <= tol) {
        return { ok: true, x: x0, fx: r0.val, err: r0.err };
      }
      trace.push({ iter: 1, x: x1, fx: r1.val, err: r1.err, method: 'Secant' });
      if (Math.abs(r1.err) <= tol) {
        return { ok: true, x: x1, fx: r1.val, err: r1.err };
      }
      for (let k = 2; k <= maxIter; k++) {
        const denom = r1.err - r0.err;
        if (!Number.isFinite(denom) || Math.abs(denom) < 1e-15) {
          return { ok: false, error: 'Secant derivative collapsed (flat region)' };
        }
        const x2 = x1 - r1.err * ((x1 - x0) / denom);
        if (!Number.isFinite(x2) || Math.abs(x2) > 1e12) {
          return { ok: false, error: 'Secant diverged' };
        }
        let r2;
        try {
          r2 = evalF(x2);
        } catch (e) {
          return { ok: false, error: e.message };
        }
        trace.push({ iter: k, x: x2, fx: r2.val, err: r2.err, method: 'Secant' });
        if (Math.abs(r2.err) <= tol) {
          return { ok: true, x: x2, fx: r2.val, err: r2.err };
        }
        if (Math.abs(x2 - x1) <= tol * 0.1) {
          return { ok: false, x: x2, fx: r2.val, err: r2.err, error: 'Secant stalled before reaching target tolerance' };
        }
        x0 = x1; r0 = r1;
        x1 = x2; r1 = r2;
      }
      return { ok: false, x: x1, fx: r1.val, err: r1.err, error: 'Max iterations reached' };
    }

    function runBisection(aIn, bIn) {
      let a = Number.isFinite(aIn) ? aIn : (Number.isFinite(x0Init) ? x0Init - 10 : -10);
      let b = Number.isFinite(bIn) ? bIn : (Number.isFinite(x0Init) ? x0Init + 10 : 10);
      if (a > b) { const tmp = a; a = b; b = tmp; }
      let ra, rb;
      try {
        ra = evalF(a);
        rb = evalF(b);
      } catch (e) {
        return { ok: false, error: e.message };
      }
      // Auto-expand bracket if same sign and user didn't force strict bounds
      if (ra.err * rb.err > 0 && loInit === null && hiInit === null) {
        const spanInit = Math.max(1, Math.abs(x0Init));
        for (let step = 1; step <= 18; step++) {
          const span = spanInit * Math.pow(2, step);
          const na = x0Init - span;
          const nb = x0Init + span;
          try {
            const rna = evalF(na);
            if (rna.err * ra.err <= 0) { b = a; rb = ra; a = na; ra = rna; break; }
            const rnb = evalF(nb);
            if (rnb.err * rb.err <= 0) { a = b; ra = rb; b = nb; rb = rnb; break; }
          } catch (_) {}
        }
      }
      if (ra.err * rb.err > 0) {
        return { ok: false, error: 'Bisection bracket [' + numFmt(a, 4) + ', ' + numFmt(b, 4) + '] does not straddle target (same sign).' };
      }
      let mid = a;
      let rm = ra;
      for (let k = 1; k <= maxIter; k++) {
        mid = 0.5 * (a + b);
        try {
          rm = evalF(mid);
        } catch (e) {
          return { ok: false, error: e.message };
        }
        trace.push({ iter: k, x: mid, fx: rm.val, err: rm.err, method: 'Bisection' });
        if (Math.abs(rm.err) <= tol || Math.abs(b - a) <= tol * 0.5) {
          return { ok: true, x: mid, fx: rm.val, err: rm.err };
        }
        if (ra.err * rm.err <= 0) {
          b = mid; rb = rm;
        } else {
          a = mid; ra = rm;
        }
      }
      return { ok: false, x: mid, fx: rm.val, err: rm.err, error: 'Max iterations reached' };
    }

    if (method === 'bisection') {
      const res = runBisection(loInit, hiInit);
      converged = !!res.ok;
      solution = res.x ?? NaN;
      finalVal = res.fx ?? NaN;
      finalErr = res.err ?? NaN;
      usedMethod = 'Bisection';
      if (!res.ok) return { ok: false, error: res.error, solution, finalVal, finalErr, method: usedMethod, trace };
    } else if (method === 'secant') {
      const res = runSecant();
      converged = !!res.ok;
      solution = res.x ?? NaN;
      finalVal = res.fx ?? NaN;
      finalErr = res.err ?? NaN;
      usedMethod = 'Secant';
      if (!res.ok) return { ok: false, error: res.error, solution, finalVal, finalErr, method: usedMethod, trace };
    } else {
      const res = runSecant();
      if (res.ok) {
        converged = true;
        solution = res.x;
        finalVal = res.fx;
        finalErr = res.err;
        usedMethod = 'Secant';
      } else {
        const bres = runBisection(loInit, hiInit);
        converged = !!bres.ok;
        solution = bres.x ?? res.x ?? NaN;
        finalVal = bres.fx ?? res.fx ?? NaN;
        finalErr = bres.err ?? res.err ?? NaN;
        usedMethod = 'Secant -> Bisection';
        if (!bres.ok) return { ok: false, error: bres.error || res.error, solution, finalVal, finalErr, method: usedMethod, trace };
      }
    }

    return { ok: converged, solution, finalVal, finalErr, method: usedMethod, iterations: trace.length, trace };
  }

  function buildSensitivityTable(opts) {
    const expr = String(opts.expr || '').trim();
    const varName = String(opts.varName || 'x').trim() || 'x';
    const rawList = String(opts.values || '').trim();
    const rows = [];
    if (!expr) return { ok: false, error: 'Enter an expression first.', rows };

    let inputs = [];
    if (rawList) {
      inputs = rawList.split(/[,\s;]+/).map((s) => parseFloat(s)).filter((n) => Number.isFinite(n));
    } else {
      const start = Number(opts.start);
      const end = Number(opts.end);
      const step = Number(opts.step);
      if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(step) || step === 0) {
        return { ok: false, error: 'Provide valid start, end, and non-zero step values.', rows };
      }
      const dir = end >= start ? Math.abs(step) : -Math.abs(step);
      let count = 0;
      for (let v = start; (dir > 0 ? v <= end + 1e-12 : v >= end - 1e-12) && count < 200; v += dir) {
        inputs.push(Number(v.toFixed(10)));
        count++;
      }
    }

    if (!inputs.length) return { ok: false, error: 'No valid numeric inputs generated.', rows };
    const target = Number.isFinite(Number(opts.target)) ? Number(opts.target) : null;
    for (const x of inputs) {
      try {
        const vars = {};
        vars[varName] = x;
        const y = evaluateExpr(expr, vars);
        rows.push({ x, y, delta: target !== null ? y - target : null, error: null });
      } catch (e) {
        rows.push({ x, y: NaN, delta: null, error: e.message });
      }
    }
    return { ok: true, rows };
  }

  /* ---------------- 2. Data Validation Rule Evaluator ---------------- */

  function validateCellValue(rule, rawValue) {
    const valStr = String(rawValue ?? '').trim();
    if (valStr === '') {
      return rule.allowBlank !== false
        ? { valid: true, message: 'Blank allowed' }
        : { valid: false, message: rule.errorMsg || 'Value is required (blank not allowed).' };
    }

    if (rule.type === 'dropdown') {
      const items = String(rule.value1 || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const ok = items.includes(valStr);
      return ok
        ? { valid: true, message: 'Matches allowed list item.' }
        : { valid: false, message: rule.errorMsg || 'Value must be one of: ' + items.join(', ') };
    }

    if (rule.type === 'whole' || rule.type === 'decimal') {
      const n = Number(valStr);
      if (!Number.isFinite(n)) {
        return { valid: false, message: rule.errorMsg || 'Must be a valid number.' };
      }
      if (rule.type === 'whole' && !Number.isInteger(n)) {
        return { valid: false, message: rule.errorMsg || 'Must be a whole integer.' };
      }
      const v1 = Number(rule.value1);
      const v2 = Number(rule.value2);
      const op = rule.operator || 'between';
      let ok = true;
      if (op === 'between') ok = n >= v1 && n <= v2;
      else if (op === 'notBetween') ok = n < v1 || n > v2;
      else if (op === 'equal') ok = n === v1;
      else if (op === 'notEqual') ok = n !== v1;
      else if (op === 'greater') ok = n > v1;
      else if (op === 'less') ok = n < v1;
      else if (op === 'greaterOrEqual') ok = n >= v1;
      else if (op === 'lessOrEqual') ok = n <= v1;
      return ok
        ? { valid: true, message: 'Number passes ' + op + ' check.' }
        : { valid: false, message: rule.errorMsg || ('Number fails rule (' + op + ' ' + rule.value1 + (op.includes('etween') ? ' and ' + rule.value2 : '') + ').') };
    }

    if (rule.type === 'date') {
      const t = Date.parse(valStr);
      if (Number.isNaN(t)) {
        return { valid: false, message: rule.errorMsg || 'Must be a valid date (YYYY-MM-DD).' };
      }
      const d1 = Date.parse(rule.value1);
      const d2 = Date.parse(rule.value2);
      const op = rule.operator || 'between';
      let ok = true;
      if (op === 'between') ok = t >= d1 && t <= d2;
      else if (op === 'notBetween') ok = t < d1 || t > d2;
      else if (op === 'greaterOrEqual') ok = t >= d1;
      else if (op === 'lessOrEqual') ok = t <= d1;
      else if (op === 'greater') ok = t > d1;
      else if (op === 'less') ok = t < d1;
      else if (op === 'equal') ok = t === d1;
      return ok
        ? { valid: true, message: 'Date passes ' + op + ' check.' }
        : { valid: false, message: rule.errorMsg || 'Date outside permitted range.' };
    }

    if (rule.type === 'custom') {
      try {
        const numeric = Number(valStr);
        const res = evaluateExpr(rule.value1, { x: Number.isFinite(numeric) ? numeric : 0, value: Number.isFinite(numeric) ? numeric : 0, len: valStr.length });
        const ok = Boolean(res);
        return ok
          ? { valid: true, message: 'Custom rule evaluated to TRUE (' + res + ').' }
          : { valid: false, message: rule.errorMsg || 'Custom rule evaluated to FALSE.' };
      } catch (e) {
        return { valid: false, message: 'Custom formula error: ' + e.message };
      }
    }

    return { valid: true, message: 'No restriction' };
  }

  /* ---------------- 3. In-Cell SVG Sparkline Generator ---------------- */

  function parseNumericList(raw) {
    const str = String(raw || '').trim();
    if (!str) return [];
    // If looks like a cell range (e.g. A1:A10), try reading from bridge first
    if (/^[A-Za-z]{1,3}\d+:[A-Za-z]{1,3}\d+$/.test(str)) {
      const fromSheet = readRangeNumbersFromBridge(str);
      if (fromSheet && fromSheet.length) return fromSheet;
    }
    return str
      .split(/[\s,;|\n\r]+/)
      .map((token) => parseFloat(token))
      .filter((n) => Number.isFinite(n));
  }

  function buildSparklineSvg(opts) {
    const data = Array.isArray(opts.data) ? opts.data.filter((n) => Number.isFinite(n)) : parseNumericList(opts.data);
    if (!data.length) return '';
    const type = opts.type || 'line';
    const w = Math.min(800, Math.max(60, parseInt(opts.width, 10) || 240));
    const h = Math.min(300, Math.max(24, parseInt(opts.height, 10) || 64));
    const pad = 6;
    const color = /^#[0-9a-fA-F]{3,8}$/.test(opts.color || '') ? opts.color : '#2563eb';
    const negColor = /^#[0-9a-fA-F]{3,8}$/.test(opts.negColor || '') ? opts.negColor : '#dc2626';
    const min = Math.min(...data);
    const max = Math.max(...data);
    const span = max - min || 1;
    const innerW = w - pad * 2;
    const innerH = h - pad * 2;
    const showMarkers = opts.markers !== false;
    const parts = [];
    parts.push(
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Sparkline chart">'
    );

    if (type === 'line') {
      const pts = data.map((v, idx) => {
        const x = data.length === 1 ? w / 2 : pad + (idx / (data.length - 1)) * innerW;
        const y = max === min ? (pad + innerH / 2) : (pad + (1 - (v - min) / span) * innerH);
        return { x, y, v, idx };
      });
      if (min < 0 && max > 0) {
        const zy = pad + (1 - (0 - min) / span) * innerH;
        parts.push('<line x1="' + pad + '" y1="' + zy.toFixed(2) + '" x2="' + (w - pad) + '" y2="' + zy.toFixed(2) + '" stroke="#94a3b8" stroke-width="1" stroke-dasharray="3 2"/>');
      }
      const d = pts.map((p, i) => (i === 0 ? 'M' : 'L') + p.x.toFixed(2) + ',' + p.y.toFixed(2)).join(' ');
      const area = d + ' L' + pts[pts.length - 1].x.toFixed(2) + ',' + (h - pad) + ' L' + pts[0].x.toFixed(2) + ',' + (h - pad) + ' Z';
      parts.push('<path d="' + area + '" fill="' + color + '" fill-opacity="0.12"/>');
      parts.push('<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>');
      if (showMarkers) {
        const minIdx = data.indexOf(min);
        const maxIdx = data.indexOf(max);
        pts.forEach((p, idx) => {
          let mc = null;
          if (idx === maxIdx) mc = '#16a34a';
          else if (idx === minIdx) mc = negColor;
          else if (idx === pts.length - 1) mc = color;
          if (mc) {
            parts.push('<circle cx="' + p.x.toFixed(2) + '" cy="' + p.y.toFixed(2) + '" r="3" fill="' + mc + '" stroke="#ffffff" stroke-width="1"/>');
          }
        });
      }
    } else if (type === 'column') {
      const zeroRef = min >= 0 ? 0 : (max <= 0 ? 0 : 0);
      const lo = Math.min(min, zeroRef);
      const hi = Math.max(max, zeroRef);
      const cSpan = hi - lo || 1;
      const zeroY = pad + (1 - (zeroRef - lo) / cSpan) * innerH;
      const slot = innerW / data.length;
      const barW = Math.max(2, slot * 0.72);
      parts.push('<line x1="' + pad + '" y1="' + zeroY.toFixed(2) + '" x2="' + (w - pad) + '" y2="' + zeroY.toFixed(2) + '" stroke="#cbd5e1" stroke-width="1"/>');
      data.forEach((v, idx) => {
        const vy = pad + (1 - (v - lo) / cSpan) * innerH;
        const x = pad + idx * slot + (slot - barW) / 2;
        const y = Math.min(vy, zeroY);
        const bh = Math.max(1.5, Math.abs(vy - zeroY));
        const fill = v < 0 ? negColor : color;
        parts.push('<rect x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + barW.toFixed(2) + '" height="' + bh.toFixed(2) + '" rx="1.5" fill="' + fill + '"/>');
      });
    } else {
      // winloss
      const midY = h / 2;
      const slot = innerW / data.length;
      const barW = Math.max(2, slot * 0.72);
      const halfH = innerH * 0.42;
      parts.push('<line x1="' + pad + '" y1="' + midY.toFixed(2) + '" x2="' + (w - pad) + '" y2="' + midY.toFixed(2) + '" stroke="#cbd5e1" stroke-width="1"/>');
      data.forEach((v, idx) => {
        const x = pad + idx * slot + (slot - barW) / 2;
        if (v > 0) {
          parts.push('<rect x="' + x.toFixed(2) + '" y="' + (midY - halfH).toFixed(2) + '" width="' + barW.toFixed(2) + '" height="' + halfH.toFixed(2) + '" rx="1.5" fill="' + color + '"/>');
        } else if (v < 0) {
          parts.push('<rect x="' + x.toFixed(2) + '" y="' + midY.toFixed(2) + '" width="' + barW.toFixed(2) + '" height="' + halfH.toFixed(2) + '" rx="1.5" fill="' + negColor + '"/>');
        } else {
          parts.push('<rect x="' + x.toFixed(2) + '" y="' + (midY - 1).toFixed(2) + '" width="' + barW.toFixed(2) + '" height="2" fill="#94a3b8"/>');
        }
      });
    }

    parts.push('</svg>');
    return parts.join('');
  }

  /* ---------------- 4. Remove Duplicates & Text-to-Columns ---------------- */

  function parseDelimiterChar(choice, custom) {
    if (choice === 'tab') return '\t';
    if (choice === 'comma') return ',';
    if (choice === 'semicolon') return ';';
    if (choice === 'pipe') return '|';
    if (choice === 'space') return ' ';
    if (choice === 'custom') return String(custom || ',');
    return ',';
  }

  function splitCsvLine(line, delim) {
    if (delim === ' ') return line.trim().split(/\s+/);
    const out = [];
    let cur = '';
    let inQuotes = false;
    const safeDelim = delim || ',';
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
        else inQuotes = !inQuotes;
      } else if (!inQuotes && line.slice(i, i + safeDelim.length) === safeDelim) {
        out.push(cur);
        cur = '';
        i += safeDelim.length - 1;
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  }

  function csvEscapeCell(v, delim) {
    const s = String(v ?? '');
    if (s.includes('"') || s.includes('\n') || s.includes(delim)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function removeDuplicates(text, opts) {
    const delim = parseDelimiterChar(opts.delim || 'comma', opts.customDelim);
    const hasHeader = !!opts.hasHeader;
    const caseSensitive = !!opts.caseSensitive;
    const trim = opts.trim !== false;
    const colsRaw = String(opts.columns || '').trim();
    const colIndices = colsRaw
      ? colsRaw.split(/[,\s]+/).map((s) => parseInt(s, 10) - 1).filter((n) => Number.isInteger(n) && n >= 0)
      : null;

    const lines = String(text || '').replace(/\r\n/g, '\n').split('\n').filter((l) => l.length > 0);
    if (!lines.length) return { total: 0, unique: 0, removed: 0, output: '' };

    const outLines = [];
    let startIdx = 0;
    if (hasHeader) {
      outLines.push(lines[0]);
      startIdx = 1;
    }

    const seen = new Set();
    let removed = 0;
    for (let i = startIdx; i < lines.length; i++) {
      const parts = splitCsvLine(lines[i], delim).map((c) => trim ? c.trim() : c);
      const keyParts = colIndices && colIndices.length
        ? colIndices.map((ci) => parts[ci] ?? '')
        : parts;
      const key = keyParts.map((p) => caseSensitive ? p : p.toLowerCase()).join('\x1f');
      if (seen.has(key)) {
        removed++;
      } else {
        seen.add(key);
        outLines.push(parts.map((c) => csvEscapeCell(c, delim)).join(delim));
      }
    }

    const dataTotal = lines.length - startIdx;
    return { total: dataTotal, unique: dataTotal - removed, removed, output: outLines.join('\n') };
  }

  function textToColumns(text, opts) {
    const lines = String(text || '').replace(/\r\n/g, '\n').split('\n').filter((l) => l.length > 0);
    if (!lines.length) return { rows: [], maxCols: 0, csv: '', tsv: '' };
    const mode = opts.mode || 'delimited';
    const trim = opts.trim !== false;
    const collapse = !!opts.collapse;
    const delim = parseDelimiterChar(opts.delim || 'comma', opts.customDelim);
    const widths = String(opts.widths || '')
      .split(/[,\s]+/)
      .map((s) => parseInt(s, 10))
      .filter((n) => Number.isInteger(n) && n > 0);

    const rows = lines.map((line) => {
      if (mode === 'fixed' && widths.length) {
        const cols = [];
        let pos = 0;
        for (const w of widths) {
          cols.push(trim ? line.slice(pos, pos + w).trim() : line.slice(pos, pos + w));
          pos += w;
        }
        if (pos < line.length) cols.push(trim ? line.slice(pos).trim() : line.slice(pos));
        return cols;
      }
      let cols = splitCsvLine(line, delim);
      if (collapse) cols = cols.filter((c) => c.length > 0);
      if (trim) cols = cols.map((c) => c.trim());
      return cols;
    });

    const maxCols = rows.reduce((m, r) => Math.max(m, r.length), 0);
    const csv = rows.map((r) => r.map((c) => csvEscapeCell(c, ',')).join(',')).join('\n');
    const tsv = rows.map((r) => r.join('\t')).join('\n');
    return { rows, maxCols, csv, tsv };
  }

  /* ---------------- Styles (NO backdrop-blur/backdrop-filter, NO 100vh) ---------------- */

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '#' + MODAL_ID + ' {',
      '  position: fixed; inset: 0; z-index: 98000;',
      '  background: rgba(15, 23, 42, 0.72);',
      '  display: none; align-items: center; justify-content: center;',
      '  padding: 12px; box-sizing: border-box;',
      '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;',
      '}',
      '#' + MODAL_ID + '.r2Sheet-open { display: flex; }',
      '.r2Sheet-dialog {',
      '  width: 100%; max-width: 980px; max-height: 92dvh;',
      '  background: #ffffff; color: #0f172a;',
      '  border-radius: 14px; border: 1px solid #cbd5e1;',
      '  box-shadow: 0 22px 50px rgba(15, 23, 42, 0.35);',
      '  display: flex; flex-direction: column; overflow: hidden;',
      '}',
      '.r2Sheet-header {',
      '  display: flex; align-items: center; justify-content: space-between; gap: 10px;',
      '  padding: 12px 16px; background: #0f172a; color: #f8fafc;',
      '}',
      '.r2Sheet-title { font-size: 16px; font-weight: 700; margin: 0; }',
      '.r2Sheet-sub { font-size: 12px; color: #cbd5e1; margin-top: 2px; }',
      '.r2Sheet-tabs {',
      '  display: flex; flex-wrap: wrap; gap: 6px;',
      '  padding: 8px 14px; background: #f1f5f9; border-bottom: 1px solid #e2e8f0;',
      '}',
      '.r2Sheet-tab {',
      '  min-height: 40px; padding: 0 14px; border-radius: 8px;',
      '  border: 1px solid #cbd5e1; background: #ffffff; color: #334155;',
      '  font-size: 13px; font-weight: 600; cursor: pointer;',
      '}',
      '.r2Sheet-tab.r2Sheet-active {',
      '  background: #1d4ed8; border-color: #1d4ed8; color: #ffffff;',
      '}',
      '.r2Sheet-body {',
      '  padding: 16px; overflow-y: auto; flex: 1 1 auto;',
      '  max-height: calc(100dvh - 180px);',
      '}',
      '.r2Sheet-panel { display: none; }',
      '.r2Sheet-panel.r2Sheet-active { display: block; }',
      '.r2Sheet-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; }',
      '.r2Sheet-field { display: flex; flex-direction: column; gap: 4px; margin-bottom: 10px; }',
      '.r2Sheet-field label { font-size: 12px; font-weight: 600; color: #334155; }',
      '.r2Sheet-input, .r2Sheet-select, .r2Sheet-textarea {',
      '  min-height: 40px; padding: 6px 10px; box-sizing: border-box;',
      '  border: 1px solid #cbd5e1; border-radius: 8px; background: #ffffff; color: #0f172a;',
      '  font-size: 14px; font-family: inherit;',
      '}',
      '.r2Sheet-select { font-size: 13px; }',
      '.r2Sheet-textarea { min-height: 92px; resize: vertical; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12.5px; }',
      '.r2Sheet-btn {',
      '  min-height: 40px; padding: 0 14px; border-radius: 8px;',
      '  border: 1px solid #cbd5e1; background: #f8fafc; color: #0f172a;',
      '  font-size: 13px; font-weight: 600; cursor: pointer;',
      '}',
      '.r2Sheet-btn-primary { background: #1d4ed8; border-color: #1d4ed8; color: #ffffff; }',
      '.r2Sheet-btn-danger { background: #dc2626; border-color: #dc2626; color: #ffffff; }',
      '.r2Sheet-btn-close { background: #1e293b; border-color: #475569; color: #f8fafc; min-width: 40px; }',
      '.r2Sheet-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 10px; }',
      '.r2Sheet-check { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; font-size: 13px; cursor: pointer; }',
      '.r2Sheet-check input { width: 18px; height: 18px; }',
      '.r2Sheet-card {',
      '  border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; margin-bottom: 12px; background: #f8fafc;',
      '}',
      '.r2Sheet-card h4 { margin: 0 0 8px 0; font-size: 14px; color: #0f172a; }',
      '.r2Sheet-summary {',
      '  padding: 10px 12px; border-radius: 8px; font-size: 13px; margin-top: 8px;',
      '  border: 1px solid #cbd5e1; background: #ffffff;',
      '}',
      '.r2Sheet-summary.r2Sheet-ok { border-color: #16a34a; background: #f0fdf4; color: #166534; }',
      '.r2Sheet-summary.r2Sheet-err { border-color: #dc2626; background: #fef2f2; color: #991b1b; }',
      '.r2Sheet-table-wrap { overflow-x: auto; max-height: 280px; border: 1px solid #e2e8f0; border-radius: 8px; background: #fff; margin-top: 8px; }',
      '.r2Sheet-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }',
      '.r2Sheet-table th, .r2Sheet-table td { padding: 6px 10px; border-bottom: 1px solid #e2e8f0; text-align: left; white-space: nowrap; }',
      '.r2Sheet-table th { background: #f1f5f9; position: sticky; top: 0; font-weight: 600; color: #334155; }',
      '.r2Sheet-spark-preview {',
      '  display: flex; align-items: center; justify-content: center;',
      '  min-height: 92px; padding: 12px; border: 1px dashed #94a3b8; border-radius: 8px; background: #ffffff;',
      '}',
      '.r2Sheet-toast {',
      '  position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);',
      '  z-index: 98010; padding: 10px 18px; border-radius: 8px;',
      '  font-size: 13px; font-weight: 600; color: #ffffff; background: #0f172a;',
      '  opacity: 0; pointer-events: none; transition: opacity 0.2s ease;',
      '}',
      '.r2Sheet-toast.r2Sheet-show { opacity: 1; }',
      '.r2Sheet-toast-ok { background: #166534; }',
      '.r2Sheet-toast-warn { background: #b45309; }',
      '.r2Sheet-badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; background: #e0f2fe; color: #0369a1; }',
      '@media (max-width: 640px) {',
      '  .r2Sheet-dialog { max-height: 96dvh; border-radius: 10px; }',
      '  .r2Sheet-body { padding: 12px; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  /* ---------------- Modal UI Builder ---------------- */

  function ensureModal() {
    injectStyles();
    let root = document.getElementById(MODAL_ID);
    if (root) return root;

    root = document.createElement('div');
    root.id = MODAL_ID;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'r2Sheet_title');

    root.innerHTML = [
      '<div class="r2Sheet-dialog">',
      '  <div class="r2Sheet-header">',
      '    <div>',
      '      <h3 id="r2Sheet_title" class="r2Sheet-title">Sheet Pro — Solver &amp; Data Tools</h3>',
      '      <div class="r2Sheet-sub">Goal Seek, Sensitivity, Validation Rules, Named Ranges, Sparklines &amp; Data Cleanup</div>',
      '    </div>',
      '    <button type="button" id="r2Sheet_closeBtn" class="r2Sheet-btn r2Sheet-btn-close" aria-label="Close">Close</button>',
      '  </div>',
      '  <div class="r2Sheet-tabs" role="tablist">',
      '    <button type="button" id="r2Sheet_tab_goalseek" class="r2Sheet-tab r2Sheet-active" data-tab="goalseek">Goal Seek &amp; What-If</button>',
      '    <button type="button" id="r2Sheet_tab_validation" class="r2Sheet-tab" data-tab="validation">Data Validation</button>',
      '    <button type="button" id="r2Sheet_tab_named" class="r2Sheet-tab" data-tab="named">Named Ranges</button>',
      '    <button type="button" id="r2Sheet_tab_spark" class="r2Sheet-tab" data-tab="spark">Sparklines</button>',
      '    <button type="button" id="r2Sheet_tab_cleanup" class="r2Sheet-tab" data-tab="cleanup">Dedup &amp; Text-to-Cols</button>',
      '  </div>',
      '  <div class="r2Sheet-body">',

      /* --- Tab 1: Goal Seek & 1-Variable Sensitivity --- */
      '    <section id="r2Sheet_panel_goalseek" class="r2Sheet-panel r2Sheet-active">',
      '      <div class="r2Sheet-card">',
      '        <h4>Goal Seek Solver (Secant / Bisection)</h4>',
      '        <div class="r2Sheet-grid">',
      '          <div class="r2Sheet-field"><label for="r2Sheet_gsExpr">Target Expression / Cell</label><input id="r2Sheet_gsExpr" class="r2Sheet-input" value="1000*(1+x)^5" placeholder="e.g. 1000*(1+x)^5 or =B2*x - 500"></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_gsVar">Changing Variable / Cell</label><input id="r2Sheet_gsVar" class="r2Sheet-input" value="x" placeholder="x or B3"></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_gsTarget">Target Value</label><input id="r2Sheet_gsTarget" class="r2Sheet-input" type="number" step="any" value="1500"></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_gsMethod">Solver Method</label><select id="r2Sheet_gsMethod" class="r2Sheet-select"><option value="auto">Auto (Secant + Bisection fallback)</option><option value="secant">Secant only</option><option value="bisection">Bisection only</option></select></div>',
      '        </div>',
      '        <div class="r2Sheet-grid">',
      '          <div class="r2Sheet-field"><label for="r2Sheet_gsGuess">Initial Guess (Secant)</label><input id="r2Sheet_gsGuess" class="r2Sheet-input" type="number" step="any" value="0.08"></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_gsLo">Bracket Low (Optional)</label><input id="r2Sheet_gsLo" class="r2Sheet-input" type="number" step="any" placeholder="Auto"></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_gsHi">Bracket High (Optional)</label><input id="r2Sheet_gsHi" class="r2Sheet-input" type="number" step="any" placeholder="Auto"></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_gsTol">Tolerance</label><input id="r2Sheet_gsTol" class="r2Sheet-input" type="number" step="any" value="0.000001"></div>',
      '        </div>',
      '        <div class="r2Sheet-row">',
      '          <button type="button" id="r2Sheet_gsRunBtn" class="r2Sheet-btn r2Sheet-btn-primary">Solve Goal Seek</button>',
      '          <button type="button" id="r2Sheet_gsPresetBtn" class="r2Sheet-btn">Load Break-Even Preset</button>',
      '          <button type="button" id="r2Sheet_gsCopyTraceBtn" class="r2Sheet-btn">Copy Trace CSV</button>',
      '        </div>',
      '        <div id="r2Sheet_gsResult" class="r2Sheet-summary">Configure expression and target value, then click Solve Goal Seek.</div>',
      '        <div id="r2Sheet_gsTraceWrap" class="r2Sheet-table-wrap" style="display:none;"></div>',
      '      </div>',
      '      <div class="r2Sheet-card">',
      '        <h4>1-Variable What-If Sensitivity Table</h4>',
      '        <div class="r2Sheet-grid">',
      '          <div class="r2Sheet-field"><label for="r2Sheet_sensStart">Start</label><input id="r2Sheet_sensStart" class="r2Sheet-input" type="number" step="any" value="0.02"></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_sensEnd">End</label><input id="r2Sheet_sensEnd" class="r2Sheet-input" type="number" step="any" value="0.14"></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_sensStep">Step</label><input id="r2Sheet_sensStep" class="r2Sheet-input" type="number" step="any" value="0.02"></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_sensList">Or Custom Values (comma-sep)</label><input id="r2Sheet_sensList" class="r2Sheet-input" placeholder="e.g. 0.04, 0.06, 0.08, 0.1"></div>',
      '        </div>',
      '        <div class="r2Sheet-row">',
      '          <button type="button" id="r2Sheet_sensRunBtn" class="r2Sheet-btn r2Sheet-btn-primary">Generate Table</button>',
      '          <button type="button" id="r2Sheet_sensCopyBtn" class="r2Sheet-btn">Copy CSV</button>',
      '          <button type="button" id="r2Sheet_sensDlBtn" class="r2Sheet-btn">Download CSV</button>',
      '        </div>',
      '        <div id="r2Sheet_sensWrap" class="r2Sheet-table-wrap" style="display:none;"></div>',
      '      </div>',
      '    </section>',

      /* --- Tab 2: Data Validation Rules --- */
      '    <section id="r2Sheet_panel_validation" class="r2Sheet-panel">',
      '      <div class="r2Sheet-card">',
      '        <h4 id="r2Sheet_valFormTitle">Add Data Validation Rule</h4>',
      '        <div class="r2Sheet-grid">',
      '          <div class="r2Sheet-field"><label for="r2Sheet_valRange">Target Range / Cells</label><input id="r2Sheet_valRange" class="r2Sheet-input" placeholder="e.g. Sheet1!B2:B50"></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_valType">Rule Type</label><select id="r2Sheet_valType" class="r2Sheet-select"><option value="dropdown">Dropdown List</option><option value="whole">Whole Number</option><option value="decimal">Decimal</option><option value="date">Date Range</option><option value="custom">Custom Rule (Expression)</option></select></div>',
      '          <div class="r2Sheet-field" id="r2Sheet_valOpWrap"><label for="r2Sheet_valOp">Condition</label><select id="r2Sheet_valOp" class="r2Sheet-select"><option value="between">Between</option><option value="notBetween">Not Between</option><option value="equal">Equal To</option><option value="notEqual">Not Equal To</option><option value="greater">Greater Than</option><option value="less">Less Than</option><option value="greaterOrEqual">Greater or Equal</option><option value="lessOrEqual">Less or Equal</option></select></div>',
      '        </div>',
      '        <div class="r2Sheet-grid">',
      '          <div class="r2Sheet-field"><label id="r2Sheet_valV1Label" for="r2Sheet_valV1">List Items (comma-separated)</label><input id="r2Sheet_valV1" class="r2Sheet-input" placeholder="High, Medium, Low"></div>',
      '          <div class="r2Sheet-field" id="r2Sheet_valV2Wrap"><label for="r2Sheet_valV2">Value 2 / Max</label><input id="r2Sheet_valV2" class="r2Sheet-input" placeholder="100 or 2026-12-31"></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_valErr">Error Message (Optional)</label><input id="r2Sheet_valErr" class="r2Sheet-input" placeholder="Shown when invalid"></div>',
      '        </div>',
      '        <div class="r2Sheet-row">',
      '          <label class="r2Sheet-check"><input id="r2Sheet_valAllowBlank" type="checkbox" checked> Allow blank cells</label>',
      '          <button type="button" id="r2Sheet_valSaveBtn" class="r2Sheet-btn r2Sheet-btn-primary">Save Rule</button>',
      '          <button type="button" id="r2Sheet_valCancelBtn" class="r2Sheet-btn" style="display:none;">Cancel Edit</button>',
      '        </div>',
      '      </div>',
      '      <div class="r2Sheet-card">',
      '        <h4>Active Validation Rules</h4>',
      '        <div id="r2Sheet_valListWrap"></div>',
      '      </div>',
      '      <div class="r2Sheet-card">',
      '        <h4>Test Value Against Rule</h4>',
      '        <div class="r2Sheet-row">',
      '          <select id="r2Sheet_valTestRule" class="r2Sheet-select" style="flex:1; min-width:180px;"></select>',
      '          <input id="r2Sheet_valTestInput" class="r2Sheet-input" style="flex:1; min-width:160px;" placeholder="Enter sample value...">',
      '          <button type="button" id="r2Sheet_valTestBtn" class="r2Sheet-btn r2Sheet-btn-primary">Validate</button>',
      '        </div>',
      '        <div id="r2Sheet_valTestResult" class="r2Sheet-summary">Select a rule and enter a value to verify.</div>',
      '      </div>',
      '    </section>',

      /* --- Tab 3: Named Ranges Manager --- */
      '    <section id="r2Sheet_panel_named" class="r2Sheet-panel">',
      '      <div class="r2Sheet-card">',
      '        <h4 id="r2Sheet_nrFormTitle">Create Named Range</h4>',
      '        <div class="r2Sheet-grid">',
      '          <div class="r2Sheet-field"><label for="r2Sheet_nrName">Range Name</label><input id="r2Sheet_nrName" class="r2Sheet-input" placeholder="e.g. TaxRate or Q4_Revenue"></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_nrRef">Refers To (Range / Cell)</label><input id="r2Sheet_nrRef" class="r2Sheet-input" placeholder="e.g. Sheet1!A1:D20"></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_nrScope">Scope</label><select id="r2Sheet_nrScope" class="r2Sheet-select"><option value="Workbook">Workbook</option><option value="Sheet1">Sheet1</option><option value="Sheet2">Sheet2</option><option value="Sheet3">Sheet3</option></select></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_nrComment">Comment (Optional)</label><input id="r2Sheet_nrComment" class="r2Sheet-input" placeholder="Purpose or notes"></div>',
      '        </div>',
      '        <div class="r2Sheet-row">',
      '          <button type="button" id="r2Sheet_nrSaveBtn" class="r2Sheet-btn r2Sheet-btn-primary">Save Named Range</button>',
      '          <button type="button" id="r2Sheet_nrCancelBtn" class="r2Sheet-btn" style="display:none;">Cancel Edit</button>',
      '          <button type="button" id="r2Sheet_nrExportBtn" class="r2Sheet-btn">Export JSON</button>',
      '        </div>',
      '      </div>',
      '      <div class="r2Sheet-card">',
      '        <div class="r2Sheet-row" style="justify-content:space-between;">',
      '          <h4 style="margin:0;">Stored Named Ranges</h4>',
      '          <input id="r2Sheet_nrFilter" class="r2Sheet-input" style="max-width:240px;" placeholder="Filter by name or ref...">',
      '        </div>',
      '        <div id="r2Sheet_nrListWrap"></div>',
      '      </div>',
      '    </section>',

      /* --- Tab 4: In-Cell SVG Sparklines --- */
      '    <section id="r2Sheet_panel_spark" class="r2Sheet-panel">',
      '      <div class="r2Sheet-card">',
      '        <h4>In-Cell SVG Sparkline Generator</h4>',
      '        <div class="r2Sheet-field"><label for="r2Sheet_spData">Numeric Values or Range (e.g. 12, -5, 18, 24, 9, 31 or A1:A10)</label><input id="r2Sheet_spData" class="r2Sheet-input" value="12, -4, 18, 24, 9, 31, 22, 40"></div>',
      '        <div class="r2Sheet-grid">',
      '          <div class="r2Sheet-field"><label for="r2Sheet_spType">Sparkline Type</label><select id="r2Sheet_spType" class="r2Sheet-select"><option value="line">Line</option><option value="column">Column</option><option value="winloss">Win / Loss</option></select></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_spWidth">Width (px)</label><input id="r2Sheet_spWidth" class="r2Sheet-input" type="number" min="60" max="800" value="260"></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_spHeight">Height (px)</label><input id="r2Sheet_spHeight" class="r2Sheet-input" type="number" min="24" max="300" value="68"></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_spColor">Primary Color</label><input id="r2Sheet_spColor" class="r2Sheet-input" type="color" value="#2563eb" style="padding:2px 4px;"></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_spNegColor">Negative / Low Color</label><input id="r2Sheet_spNegColor" class="r2Sheet-input" type="color" value="#dc2626" style="padding:2px 4px;"></div>',
      '        </div>',
      '        <div class="r2Sheet-row">',
      '          <label class="r2Sheet-check"><input id="r2Sheet_spMarkers" type="checkbox" checked> Highlight min / max / last markers</label>',
      '          <button type="button" id="r2Sheet_spGenBtn" class="r2Sheet-btn r2Sheet-btn-primary">Render Sparkline</button>',
      '          <button type="button" id="r2Sheet_spCopySvgBtn" class="r2Sheet-btn">Copy SVG</button>',
      '          <button type="button" id="r2Sheet_spCopyUriBtn" class="r2Sheet-btn">Copy Data URI</button>',
      '          <button type="button" id="r2Sheet_spDlBtn" class="r2Sheet-btn">Download .svg</button>',
      '        </div>',
      '        <div id="r2Sheet_spPreview" class="r2Sheet-spark-preview"></div>',
      '        <div id="r2Sheet_spStats" class="r2Sheet-summary"></div>',
      '      </div>',
      '    </section>',

      /* --- Tab 5: Remove Duplicates & Text-to-Columns --- */
      '    <section id="r2Sheet_panel_cleanup" class="r2Sheet-panel">',
      '      <div class="r2Sheet-card">',
      '        <h4>Remove Duplicates</h4>',
      '        <div class="r2Sheet-field"><label for="r2Sheet_ddInput">Input Rows (CSV / TSV / Delimited)</label><textarea id="r2Sheet_ddInput" class="r2Sheet-textarea" placeholder="Name,Dept&#10;Alice,Sales&#10;Bob,Eng&#10;alice,Sales"></textarea></div>',
      '        <div class="r2Sheet-grid">',
      '          <div class="r2Sheet-field"><label for="r2Sheet_ddDelim">Delimiter</label><select id="r2Sheet_ddDelim" class="r2Sheet-select"><option value="comma">Comma (,)</option><option value="tab">Tab</option><option value="semicolon">Semicolon (;)</option><option value="pipe">Pipe (|)</option><option value="space">Space</option><option value="custom">Custom</option></select></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_ddCustom">Custom Delimiter</label><input id="r2Sheet_ddCustom" class="r2Sheet-input" placeholder="e.g. :"></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_ddCols">Columns to Check (1-based, blank = all)</label><input id="r2Sheet_ddCols" class="r2Sheet-input" placeholder="e.g. 1, 2"></div>',
      '        </div>',
      '        <div class="r2Sheet-row">',
      '          <label class="r2Sheet-check"><input id="r2Sheet_ddHeader" type="checkbox" checked> Has header row</label>',
      '          <label class="r2Sheet-check"><input id="r2Sheet_ddCase" type="checkbox"> Case-sensitive</label>',
      '          <button type="button" id="r2Sheet_ddRunBtn" class="r2Sheet-btn r2Sheet-btn-primary">Remove Duplicates</button>',
      '          <button type="button" id="r2Sheet_ddCopyBtn" class="r2Sheet-btn">Copy Result</button>',
      '          <button type="button" id="r2Sheet_ddDlBtn" class="r2Sheet-btn">Download CSV</button>',
      '        </div>',
      '        <div id="r2Sheet_ddStats" class="r2Sheet-summary">Paste rows and click Remove Duplicates.</div>',
      '        <div class="r2Sheet-field" style="margin-top:8px;"><label for="r2Sheet_ddOutput">Deduplicated Output</label><textarea id="r2Sheet_ddOutput" class="r2Sheet-textarea" readonly></textarea></div>',
      '      </div>',
      '      <div class="r2Sheet-card">',
      '        <h4>Text-to-Columns</h4>',
      '        <div class="r2Sheet-field"><label for="r2Sheet_tcInput">Input Lines</label><textarea id="r2Sheet_tcInput" class="r2Sheet-textarea" placeholder="2026-01-15 | Acme Corp | 1250.00"></textarea></div>',
      '        <div class="r2Sheet-grid">',
      '          <div class="r2Sheet-field"><label for="r2Sheet_tcMode">Split Mode</label><select id="r2Sheet_tcMode" class="r2Sheet-select"><option value="delimited">Delimited</option><option value="fixed">Fixed Width</option></select></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_tcDelim">Delimiter</label><select id="r2Sheet_tcDelim" class="r2Sheet-select"><option value="comma">Comma (,)</option><option value="pipe">Pipe (|)</option><option value="tab">Tab</option><option value="semicolon">Semicolon (;)</option><option value="space">Space</option><option value="custom">Custom</option></select></div>',
      '          <div class="r2Sheet-field"><label for="r2Sheet_tcCustom">Custom Delim / Widths</label><input id="r2Sheet_tcCustom" class="r2Sheet-input" placeholder="e.g. : or widths 10, 12, 8"></div>',
      '        </div>',
      '        <div class="r2Sheet-row">',
      '          <label class="r2Sheet-check"><input id="r2Sheet_tcCollapse" type="checkbox"> Skip empty tokens</label>',
      '          <button type="button" id="r2Sheet_tcRunBtn" class="r2Sheet-btn r2Sheet-btn-primary">Split Columns</button>',
      '          <button type="button" id="r2Sheet_tcCopyCsvBtn" class="r2Sheet-btn">Copy CSV</button>',
      '          <button type="button" id="r2Sheet_tcCopyTsvBtn" class="r2Sheet-btn">Copy TSV</button>',
      '          <button type="button" id="r2Sheet_tcDlBtn" class="r2Sheet-btn">Download CSV</button>',
      '        </div>',
      '        <div id="r2Sheet_tcPreview" class="r2Sheet-table-wrap" style="display:none;"></div>',
      '      </div>',
      '    </section>',

      '  </div>',
      '</div>'
    ].join('\n');

    document.body.appendChild(root);

    let toast = document.getElementById(TOAST_ID);
    if (!toast) {
      toast = document.createElement('div');
      toast.id = TOAST_ID;
      toast.className = 'r2Sheet-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }

    wireModalEvents(root);
    return root;
  }

  /* ---------------- UI Event Wiring ---------------- */

  function switchTab(tabName) {
    const valid = ['goalseek', 'validation', 'named', 'spark', 'cleanup'];
    const target = valid.includes(tabName) ? tabName : 'goalseek';
    activeTab = target;
    valid.forEach((t) => {
      const btn = document.getElementById('r2Sheet_tab_' + t);
      const panel = document.getElementById('r2Sheet_panel_' + t);
      if (btn) btn.classList.toggle('r2Sheet-active', t === target);
      if (panel) panel.classList.toggle('r2Sheet-active', t === target);
    });
    if (target === 'validation') renderValidationRules();
    if (target === 'named') renderNamedRanges();
    if (target === 'spark') renderSparkline();
  }

  function updateValidationFormLabels() {
    const type = document.getElementById('r2Sheet_valType').value;
    const opWrap = document.getElementById('r2Sheet_valOpWrap');
    const v1Label = document.getElementById('r2Sheet_valV1Label');
    const v2Wrap = document.getElementById('r2Sheet_valV2Wrap');
    const op = document.getElementById('r2Sheet_valOp').value;
    if (type === 'dropdown') {
      opWrap.style.display = 'none';
      v2Wrap.style.display = 'none';
      v1Label.textContent = 'List Items (comma-separated)';
    } else if (type === 'custom') {
      opWrap.style.display = 'none';
      v2Wrap.style.display = 'none';
      v1Label.textContent = 'Custom Formula (uses x / value / len)';
    } else {
      opWrap.style.display = 'flex';
      const needsV2 = op === 'between' || op === 'notBetween';
      v2Wrap.style.display = needsV2 ? 'flex' : 'none';
      v1Label.textContent = type === 'date' ? (needsV2 ? 'Start Date (YYYY-MM-DD)' : 'Date (YYYY-MM-DD)') : (needsV2 ? 'Value 1 / Min' : 'Value');
    }
  }

  function renderValidationRules() {
    const rules = getValidationRules();
    const wrap = document.getElementById('r2Sheet_valListWrap');
    const sel = document.getElementById('r2Sheet_valTestRule');
    if (!wrap || !sel) return;

    if (!rules.length) {
      wrap.innerHTML = '<div class="r2Sheet-summary">No validation rules defined yet. Add one above.</div>';
      sel.innerHTML = '<option value="">No rules available</option>';
      return;
    }

    const typeLabels = {
      dropdown: 'Dropdown List',
      whole: 'Whole Number',
      decimal: 'Decimal',
      date: 'Date Range',
      custom: 'Custom Rule'
    };

    const rowsHtml = rules.map((r) => {
      const detail = (r.type === 'dropdown' || r.type === 'custom')
        ? esc(r.value1)
        : esc(r.operator + ': ' + r.value1 + ((r.operator === 'between' || r.operator === 'notBetween') ? ' .. ' + r.value2 : ''));
      const delLabel = pendingDeleteRuleId === r.id ? 'Confirm Delete' : 'Delete';
      const delClass = pendingDeleteRuleId === r.id ? 'r2Sheet-btn r2Sheet-btn-danger' : 'r2Sheet-btn';
      return '<tr>'
        + '<td><strong>' + esc(r.range) + '</strong></td>'
        + '<td><span class="r2Sheet-badge">' + esc(typeLabels[r.type] || r.type) + '</span></td>'
        + '<td>' + detail + '</td>'
        + '<td>' + (r.allowBlank !== false ? 'Yes' : 'No') + '</td>'
        + '<td>'
        + '<button type="button" class="r2Sheet-btn" data-val-edit="' + esc(r.id) + '" style="margin-right:6px;">Edit</button>'
        + '<button type="button" class="' + delClass + '" data-val-del="' + esc(r.id) + '">' + delLabel + '</button>'
        + '</td>'
        + '</tr>';
    }).join('');

    wrap.innerHTML = '<div class="r2Sheet-table-wrap"><table class="r2Sheet-table"><thead><tr><th>Range</th><th>Type</th><th>Criteria</th><th>Blank?</th><th>Actions</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>';
    sel.innerHTML = rules.map((r) => '<option value="' + esc(r.id) + '">' + esc(r.range + ' (' + (typeLabels[r.type] || r.type) + ')') + '</option>').join('');
  }

  function renderNamedRanges() {
    const ranges = getNamedRanges();
    const filterEl = document.getElementById('r2Sheet_nrFilter');
    const q = (filterEl ? filterEl.value : '').trim().toLowerCase();
    const wrap = document.getElementById('r2Sheet_nrListWrap');
    if (!wrap) return;

    const filtered = q
      ? ranges.filter((nr) => (nr.name || '').toLowerCase().includes(q) || (nr.ref || '').toLowerCase().includes(q) || (nr.scope || '').toLowerCase().includes(q))
      : ranges;

    if (!filtered.length) {
      wrap.innerHTML = '<div class="r2Sheet-summary">' + (ranges.length ? 'No named ranges match your filter.' : 'No named ranges stored yet. Create one above.') + '</div>';
      return;
    }

    const rowsHtml = filtered.map((nr) => {
      const delLabel = pendingDeleteRangeId === nr.id ? 'Confirm Delete' : 'Delete';
      const delClass = pendingDeleteRangeId === nr.id ? 'r2Sheet-btn r2Sheet-btn-danger' : 'r2Sheet-btn';
      return '<tr>'
        + '<td><strong>' + esc(nr.name) + '</strong></td>'
        + '<td><code>' + esc(nr.ref) + '</code></td>'
        + '<td><span class="r2Sheet-badge">' + esc(nr.scope || 'Workbook') + '</span></td>'
        + '<td>' + esc(nr.comment || '') + '</td>'
        + '<td>'
        + '<button type="button" class="r2Sheet-btn" data-nr-copy="' + esc('=' + nr.name) + '" style="margin-right:6px;">Copy Ref</button>'
        + '<button type="button" class="r2Sheet-btn" data-nr-edit="' + esc(nr.id) + '" style="margin-right:6px;">Edit</button>'
        + '<button type="button" class="' + delClass + '" data-nr-del="' + esc(nr.id) + '">' + delLabel + '</button>'
        + '</td>'
        + '</tr>';
    }).join('');

    wrap.innerHTML = '<div class="r2Sheet-table-wrap"><table class="r2Sheet-table"><thead><tr><th>Name</th><th>Refers To</th><th>Scope</th><th>Comment</th><th>Actions</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>';
  }

  function renderSparkline() {
    const raw = document.getElementById('r2Sheet_spData').value;
    const data = parseNumericList(raw);
    const preview = document.getElementById('r2Sheet_spPreview');
    const stats = document.getElementById('r2Sheet_spStats');
    if (!data.length) {
      lastSparklineSvg = '';
      preview.innerHTML = '<span style="color:#64748b; font-size:13px;">Enter one or more numbers (comma-separated or cell range).</span>';
      stats.className = 'r2Sheet-summary r2Sheet-err';
      stats.textContent = 'No valid numeric data found.';
      return;
    }
    const svg = buildSparklineSvg({
      data,
      type: document.getElementById('r2Sheet_spType').value,
      width: document.getElementById('r2Sheet_spWidth').value,
      height: document.getElementById('r2Sheet_spHeight').value,
      color: document.getElementById('r2Sheet_spColor').value,
      negColor: document.getElementById('r2Sheet_spNegColor').value,
      markers: document.getElementById('r2Sheet_spMarkers').checked
    });
    lastSparklineSvg = svg;
    preview.innerHTML = svg;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const avg = data.reduce((s, v) => s + v, 0) / data.length;
    stats.className = 'r2Sheet-summary r2Sheet-ok';
    stats.textContent = 'Points: ' + data.length + ' | Min: ' + numFmt(min, 4) + ' | Max: ' + numFmt(max, 4) + ' | Avg: ' + numFmt(avg, 4) + ' | SVG Bytes: ' + svg.length;
  }

  function wireModalEvents(root) {
    document.getElementById('r2Sheet_closeBtn').addEventListener('click', closeModal);
    root.addEventListener('click', (e) => {
      if (e.target === root) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && root.classList.contains('r2Sheet-open')) closeModal();
    });

    root.querySelectorAll('.r2Sheet-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    });

    /* Goal Seek events */
    document.getElementById('r2Sheet_gsPresetBtn').addEventListener('click', () => {
      document.getElementById('r2Sheet_gsExpr').value = '120*x - (40*x + 25000)';
      document.getElementById('r2Sheet_gsVar').value = 'x';
      document.getElementById('r2Sheet_gsTarget').value = '0';
      document.getElementById('r2Sheet_gsGuess').value = '200';
      document.getElementById('r2Sheet_sensStart').value = '100';
      document.getElementById('r2Sheet_sensEnd').value = '600';
      document.getElementById('r2Sheet_sensStep').value = '50';
      showToast('Loaded break-even preset', 'info');
    });

    document.getElementById('r2Sheet_gsRunBtn').addEventListener('click', () => {
      const expr = document.getElementById('r2Sheet_gsExpr').value;
      const varName = document.getElementById('r2Sheet_gsVar').value;
      const target = document.getElementById('r2Sheet_gsTarget').value;
      const res = solveGoalSeek({
        expr,
        varName,
        target,
        method: document.getElementById('r2Sheet_gsMethod').value,
        guess: document.getElementById('r2Sheet_gsGuess').value,
        lo: document.getElementById('r2Sheet_gsLo').value,
        hi: document.getElementById('r2Sheet_gsHi').value,
        tol: document.getElementById('r2Sheet_gsTol').value
      });
      lastGoalSeekTrace = res.trace || [];
      const sumEl = document.getElementById('r2Sheet_gsResult');
      const wrap = document.getElementById('r2Sheet_gsTraceWrap');
      if (res.ok) {
        const wroteCell = writeCellToBridge(varName, res.solution);
        sumEl.className = 'r2Sheet-summary r2Sheet-ok';
        sumEl.textContent = 'Converged (' + res.method + ', ' + res.iterations + ' steps): ' + varName + ' = ' + numFmt(res.solution, 8) + ' -> f(' + varName + ') = ' + numFmt(res.finalVal, 8) + ' (error: ' + numFmt(res.finalErr, 9) + ')' + (wroteCell ? ' [Applied to Sheet cell ' + String(varName).trim().toUpperCase() + ']' : '');
      } else {
        sumEl.className = 'r2Sheet-summary r2Sheet-err';
        sumEl.textContent = 'Did not converge: ' + (res.error || 'Unknown error');
      }
      if (lastGoalSeekTrace.length) {
        const rows = lastGoalSeekTrace.map((r) => '<tr><td>' + r.iter + '</td><td>' + esc(r.method) + '</td><td>' + numFmt(r.x, 8) + '</td><td>' + numFmt(r.fx, 8) + '</td><td>' + numFmt(r.err, 8) + '</td></tr>').join('');
        wrap.innerHTML = '<table class="r2Sheet-table"><thead><tr><th>Iter</th><th>Method</th><th>' + esc(varName) + '</th><th>f(' + esc(varName) + ')</th><th>Error</th></tr></thead><tbody>' + rows + '</tbody></table>';
        wrap.style.display = 'block';
      } else {
        wrap.style.display = 'none';
      }
    });

    document.getElementById('r2Sheet_gsCopyTraceBtn').addEventListener('click', () => {
      if (!lastGoalSeekTrace.length) { showToast('Run Goal Seek first', 'warn'); return; }
      const csv = ['iter,method,x,fx,error'].concat(lastGoalSeekTrace.map((r) => [r.iter, r.method, r.x, r.fx, r.err].join(','))).join('\n');
      copyText(csv);
    });

    /* Sensitivity events */
    document.getElementById('r2Sheet_sensRunBtn').addEventListener('click', () => {
      const expr = document.getElementById('r2Sheet_gsExpr').value;
      const varName = document.getElementById('r2Sheet_gsVar').value;
      const res = buildSensitivityTable({
        expr,
        varName,
        start: document.getElementById('r2Sheet_sensStart').value,
        end: document.getElementById('r2Sheet_sensEnd').value,
        step: document.getElementById('r2Sheet_sensStep').value,
        values: document.getElementById('r2Sheet_sensList').value,
        target: document.getElementById('r2Sheet_gsTarget').value
      });
      const wrap = document.getElementById('r2Sheet_sensWrap');
      if (!res.ok) {
        showToast(res.error || 'Could not build table', 'warn');
        wrap.style.display = 'none';
        return;
      }
      lastSensitivityRows = res.rows;
      const rows = res.rows.map((r) => '<tr><td>' + numFmt(r.x, 6) + '</td><td>' + (r.error ? esc('ERR: ' + r.error) : numFmt(r.y, 6)) + '</td><td>' + (r.delta !== null && !r.error ? numFmt(r.delta, 6) : '-') + '</td></tr>').join('');
      wrap.innerHTML = '<table class="r2Sheet-table"><thead><tr><th>' + esc(varName) + '</th><th>f(' + esc(varName) + ')</th><th>Delta vs Target</th></tr></thead><tbody>' + rows + '</tbody></table>';
      wrap.style.display = 'block';
    });

    function sensitivityCsv() {
      const varName = document.getElementById('r2Sheet_gsVar').value || 'x';
      return [varName + ',output,delta_vs_target'].concat(lastSensitivityRows.map((r) => [r.x, r.error ? '' : r.y, r.delta ?? ''].join(','))).join('\n');
    }
    document.getElementById('r2Sheet_sensCopyBtn').addEventListener('click', () => {
      if (!lastSensitivityRows.length) { showToast('Generate table first', 'warn'); return; }
      copyText(sensitivityCsv());
    });
    document.getElementById('r2Sheet_sensDlBtn').addEventListener('click', () => {
      if (!lastSensitivityRows.length) { showToast('Generate table first', 'warn'); return; }
      downloadFile(sensitivityCsv(), 'sensitivity_table.csv', 'text/csv;charset=utf-8');
    });

    /* Data Validation events */
    document.getElementById('r2Sheet_valType').addEventListener('change', updateValidationFormLabels);
    document.getElementById('r2Sheet_valOp').addEventListener('change', updateValidationFormLabels);
    updateValidationFormLabels();

    function resetValForm() {
      editingRuleId = null;
      pendingDeleteRuleId = null;
      document.getElementById('r2Sheet_valFormTitle').textContent = 'Add Data Validation Rule';
      document.getElementById('r2Sheet_valRange').value = '';
      document.getElementById('r2Sheet_valV1').value = '';
      document.getElementById('r2Sheet_valV2').value = '';
      document.getElementById('r2Sheet_valErr').value = '';
      document.getElementById('r2Sheet_valAllowBlank').checked = true;
      document.getElementById('r2Sheet_valCancelBtn').style.display = 'none';
    }
    document.getElementById('r2Sheet_valCancelBtn').addEventListener('click', resetValForm);

    document.getElementById('r2Sheet_valSaveBtn').addEventListener('click', () => {
      const range = document.getElementById('r2Sheet_valRange').value.trim();
      const type = document.getElementById('r2Sheet_valType').value;
      const operator = document.getElementById('r2Sheet_valOp').value;
      const value1 = document.getElementById('r2Sheet_valV1').value.trim();
      const value2 = document.getElementById('r2Sheet_valV2').value.trim();
      const errorMsg = document.getElementById('r2Sheet_valErr').value.trim();
      const allowBlank = document.getElementById('r2Sheet_valAllowBlank').checked;
      if (!range) { showToast('Target range is required', 'warn'); return; }
      if (!value1) { showToast('Rule criteria value is required', 'warn'); return; }

      const rules = getValidationRules().slice();
      const payload = { id: editingRuleId || makeId('vr'), range, type, operator, value1, value2, errorMsg, allowBlank, updatedAt: new Date().toISOString() };
      if (editingRuleId) {
        const idx = rules.findIndex((r) => r.id === editingRuleId);
        if (idx >= 0) rules[idx] = payload;
        else rules.push(payload);
      } else {
        rules.push(payload);
      }
      saveValidationRules(rules);
      resetValForm();
      renderValidationRules();
      showToast('Validation rule saved', 'ok');
    });

    document.getElementById('r2Sheet_valListWrap').addEventListener('click', (e) => {
      const editId = e.target.getAttribute('data-val-edit');
      const delId = e.target.getAttribute('data-val-del');
      if (editId) {
        const rule = getValidationRules().find((r) => r.id === editId);
        if (!rule) return;
        editingRuleId = rule.id;
        pendingDeleteRuleId = null;
        document.getElementById('r2Sheet_valFormTitle').textContent = 'Edit Data Validation Rule';
        document.getElementById('r2Sheet_valRange').value = rule.range || '';
        document.getElementById('r2Sheet_valType').value = rule.type || 'dropdown';
        document.getElementById('r2Sheet_valOp').value = rule.operator || 'between';
        document.getElementById('r2Sheet_valV1').value = rule.value1 || '';
        document.getElementById('r2Sheet_valV2').value = rule.value2 || '';
        document.getElementById('r2Sheet_valErr').value = rule.errorMsg || '';
        document.getElementById('r2Sheet_valAllowBlank').checked = rule.allowBlank !== false;
        document.getElementById('r2Sheet_valCancelBtn').style.display = 'inline-block';
        updateValidationFormLabels();
      } else if (delId) {
        if (pendingDeleteRuleId !== delId) {
          pendingDeleteRuleId = delId;
          renderValidationRules();
          showToast('Click Confirm Delete to remove rule', 'warn');
          return;
        }
        const next = getValidationRules().filter((r) => r.id !== delId);
        saveValidationRules(next);
        pendingDeleteRuleId = null;
        renderValidationRules();
        showToast('Validation rule deleted', 'ok');
      }
    });

    document.getElementById('r2Sheet_valTestBtn').addEventListener('click', () => {
      const id = document.getElementById('r2Sheet_valTestRule').value;
      const val = document.getElementById('r2Sheet_valTestInput').value;
      const rule = getValidationRules().find((r) => r.id === id);
      const out = document.getElementById('r2Sheet_valTestResult');
      if (!rule) {
        out.className = 'r2Sheet-summary r2Sheet-err';
        out.textContent = 'Add and select a validation rule first.';
        return;
      }
      const check = validateCellValue(rule, val);
      out.className = 'r2Sheet-summary ' + (check.valid ? 'r2Sheet-ok' : 'r2Sheet-err');
      out.textContent = (check.valid ? 'VALID: ' : 'INVALID: ') + check.message;
    });

    /* Named Ranges events */
    function resetNrForm() {
      editingRangeId = null;
      pendingDeleteRangeId = null;
      document.getElementById('r2Sheet_nrFormTitle').textContent = 'Create Named Range';
      document.getElementById('r2Sheet_nrName').value = '';
      document.getElementById('r2Sheet_nrRef').value = '';
      document.getElementById('r2Sheet_nrScope').value = 'Workbook';
      document.getElementById('r2Sheet_nrComment').value = '';
      document.getElementById('r2Sheet_nrCancelBtn').style.display = 'none';
    }
    document.getElementById('r2Sheet_nrCancelBtn').addEventListener('click', resetNrForm);
    document.getElementById('r2Sheet_nrFilter').addEventListener('input', renderNamedRanges);

    document.getElementById('r2Sheet_nrSaveBtn').addEventListener('click', () => {
      const name = document.getElementById('r2Sheet_nrName').value.trim();
      const ref = document.getElementById('r2Sheet_nrRef').value.trim();
      const scope = document.getElementById('r2Sheet_nrScope').value;
      const comment = document.getElementById('r2Sheet_nrComment').value.trim();
      if (!/^[A-Za-z_][A-Za-z0-9_.]*$/.test(name)) {
        showToast('Invalid name (start with letter/_, no spaces)', 'warn');
        return;
      }
      if (!ref) { showToast('Range reference is required', 'warn'); return; }
      const ranges = getNamedRanges().slice();
      const dup = ranges.find((r) => r.id !== editingRangeId && r.name.toLowerCase() === name.toLowerCase() && (r.scope || 'Workbook') === scope);
      if (dup) { showToast('Name already exists in ' + scope, 'warn'); return; }
      const payload = { id: editingRangeId || makeId('nr'), name, ref, scope, comment, updatedAt: new Date().toISOString() };
      if (editingRangeId) {
        const idx = ranges.findIndex((r) => r.id === editingRangeId);
        if (idx >= 0) ranges[idx] = payload;
        else ranges.push(payload);
      } else {
        ranges.push(payload);
      }
      saveNamedRanges(ranges);
      resetNrForm();
      renderNamedRanges();
      showToast('Named range saved', 'ok');
    });

    document.getElementById('r2Sheet_nrExportBtn').addEventListener('click', () => {
      const ranges = getNamedRanges();
      if (!ranges.length) { showToast('No named ranges to export', 'warn'); return; }
      downloadFile(JSON.stringify(ranges, null, 2), 'named_ranges.json', 'application/json;charset=utf-8');
    });

    document.getElementById('r2Sheet_nrListWrap').addEventListener('click', (e) => {
      const copyRef = e.target.getAttribute('data-nr-copy');
      const editId = e.target.getAttribute('data-nr-edit');
      const delId = e.target.getAttribute('data-nr-del');
      if (copyRef) {
        copyText(copyRef);
      } else if (editId) {
        const nr = getNamedRanges().find((r) => r.id === editId);
        if (!nr) return;
        editingRangeId = nr.id;
        pendingDeleteRangeId = null;
        document.getElementById('r2Sheet_nrFormTitle').textContent = 'Edit Named Range';
        document.getElementById('r2Sheet_nrName').value = nr.name || '';
        document.getElementById('r2Sheet_nrRef').value = nr.ref || '';
        document.getElementById('r2Sheet_nrScope').value = nr.scope || 'Workbook';
        document.getElementById('r2Sheet_nrComment').value = nr.comment || '';
        document.getElementById('r2Sheet_nrCancelBtn').style.display = 'inline-block';
      } else if (delId) {
        if (pendingDeleteRangeId !== delId) {
          pendingDeleteRangeId = delId;
          renderNamedRanges();
          showToast('Click Confirm Delete to remove named range', 'warn');
          return;
        }
        saveNamedRanges(getNamedRanges().filter((r) => r.id !== delId));
        pendingDeleteRangeId = null;
        renderNamedRanges();
        showToast('Named range deleted', 'ok');
      }
    });

    /* Sparkline events */
    document.getElementById('r2Sheet_spGenBtn').addEventListener('click', renderSparkline);
    ['r2Sheet_spType', 'r2Sheet_spMarkers'].forEach((id) => {
      document.getElementById(id).addEventListener('change', renderSparkline);
    });
    document.getElementById('r2Sheet_spCopySvgBtn').addEventListener('click', () => {
      if (!lastSparklineSvg) renderSparkline();
      if (lastSparklineSvg) copyText(lastSparklineSvg);
    });
    document.getElementById('r2Sheet_spCopyUriBtn').addEventListener('click', () => {
      if (!lastSparklineSvg) renderSparkline();
      if (lastSparklineSvg) copyText('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(lastSparklineSvg));
    });
    document.getElementById('r2Sheet_spDlBtn').addEventListener('click', () => {
      if (!lastSparklineSvg) renderSparkline();
      if (lastSparklineSvg) downloadFile(lastSparklineSvg, 'sparkline.svg', 'image/svg+xml;charset=utf-8');
    });

    /* Cleanup events */
    document.getElementById('r2Sheet_ddRunBtn').addEventListener('click', () => {
      const res = removeDuplicates(document.getElementById('r2Sheet_ddInput').value, {
        delim: document.getElementById('r2Sheet_ddDelim').value,
        customDelim: document.getElementById('r2Sheet_ddCustom').value,
        columns: document.getElementById('r2Sheet_ddCols').value,
        hasHeader: document.getElementById('r2Sheet_ddHeader').checked,
        caseSensitive: document.getElementById('r2Sheet_ddCase').checked
      });
      lastDedupOutput = res.output;
      document.getElementById('r2Sheet_ddOutput').value = res.output;
      const stats = document.getElementById('r2Sheet_ddStats');
      stats.className = 'r2Sheet-summary r2Sheet-ok';
      stats.textContent = 'Total data rows: ' + res.total + ' | Unique kept: ' + res.unique + ' | Duplicates removed: ' + res.removed;
    });
    document.getElementById('r2Sheet_ddCopyBtn').addEventListener('click', () => {
      if (!lastDedupOutput) { showToast('Run Remove Duplicates first', 'warn'); return; }
      copyText(lastDedupOutput);
    });
    document.getElementById('r2Sheet_ddDlBtn').addEventListener('click', () => {
      if (!lastDedupOutput) { showToast('Run Remove Duplicates first', 'warn'); return; }
      downloadFile(lastDedupOutput, 'deduplicated.csv', 'text/csv;charset=utf-8');
    });

    document.getElementById('r2Sheet_tcRunBtn').addEventListener('click', () => {
      const mode = document.getElementById('r2Sheet_tcMode').value;
      const customVal = document.getElementById('r2Sheet_tcCustom').value;
      const res = textToColumns(document.getElementById('r2Sheet_tcInput').value, {
        mode,
        delim: document.getElementById('r2Sheet_tcDelim').value,
        customDelim: mode === 'delimited' ? customVal : '',
        widths: mode === 'fixed' ? customVal : '',
        collapse: document.getElementById('r2Sheet_tcCollapse').checked
      });
      lastT2cOutput = res.csv;
      const wrap = document.getElementById('r2Sheet_tcPreview');
      if (!res.rows.length) {
        wrap.style.display = 'none';
        showToast('Enter at least one line to split', 'warn');
        return;
      }
      const head = Array.from({ length: res.maxCols }, (_, idx) => '<th>Col ' + (idx + 1) + '</th>').join('');
      const body = res.rows.slice(0, 100).map((r) => '<tr>' + Array.from({ length: res.maxCols }, (_, idx) => '<td>' + esc(r[idx] ?? '') + '</td>').join('') + '</tr>').join('');
      wrap.innerHTML = '<table class="r2Sheet-table"><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table>';
      wrap.style.display = 'block';
      wrap.setAttribute('data-tsv', res.tsv);
    });
    document.getElementById('r2Sheet_tcCopyCsvBtn').addEventListener('click', () => {
      if (!lastT2cOutput) { showToast('Split columns first', 'warn'); return; }
      copyText(lastT2cOutput);
    });
    document.getElementById('r2Sheet_tcCopyTsvBtn').addEventListener('click', () => {
      const tsv = document.getElementById('r2Sheet_tcPreview').getAttribute('data-tsv') || '';
      if (!tsv) { showToast('Split columns first', 'warn'); return; }
      copyText(tsv);
    });
    document.getElementById('r2Sheet_tcDlBtn').addEventListener('click', () => {
      if (!lastT2cOutput) { showToast('Split columns first', 'warn'); return; }
      downloadFile(lastT2cOutput, 'text_to_columns.csv', 'text/csv;charset=utf-8');
    });
  }

  /* ---------------- Public API ---------------- */

  function openModal(tab) {
    const root = ensureModal();
    root.classList.add('r2Sheet-open');
    switchTab(tab || activeTab || 'goalseek');
    return true;
  }

  function closeModal() {
    const root = document.getElementById(MODAL_ID);
    if (root) root.classList.remove('r2Sheet-open');
    return true;
  }

  const API = {
    __initialized: true,
    version: 'r2_02_v1',
    open: openModal,
    close: closeModal,
    solveGoalSeek,
    buildSensitivityTable,
    validateCellValue,
    getValidationRules,
    saveValidationRules,
    getNamedRanges,
    saveNamedRanges,
    buildSparklineSvg,
    removeDuplicates,
    textToColumns,
    evaluateExpr
  };

  window.__sdsR2SheetSolver = API;

  /* ---------------- Command Bus Registration ---------------- */

  function registerCommands() {
    if (!window.SDSCmd || typeof window.SDSCmd.registerMany !== 'function') return false;
    window.SDSCmd.registerMany([
      {
        id: 'sheet.goalSeek',
        label: 'Sheet Pro: Goal Seek & What-If Sensitivity',
        category: 'Sheet Pro',
        module: 'sheet',
        keywords: 'goal seek what if sensitivity solver secant bisection break even',
        run: () => openModal('goalseek')
      },
      {
        id: 'sheet.dataValidation',
        label: 'Sheet Pro: Data Validation Rules',
        category: 'Sheet Pro',
        module: 'sheet',
        keywords: 'data validation dropdown whole decimal date range custom rule',
        run: () => openModal('validation')
      },
      {
        id: 'sheet.namedRanges',
        label: 'Sheet Pro: Named Ranges Manager',
        category: 'Sheet Pro',
        module: 'sheet',
        keywords: 'named range manager workbook scope alias formula',
        run: () => openModal('named')
      },
      {
        id: 'sheet.sparklines',
        label: 'Sheet Pro: In-Cell SVG Sparklines',
        category: 'Sheet Pro',
        module: 'sheet',
        keywords: 'sparkline svg line column win loss mini chart',
        run: () => openModal('spark')
      },
      {
        id: 'sheet.cleanup',
        label: 'Sheet Pro: Remove Duplicates & Text-to-Columns',
        category: 'Sheet Pro',
        module: 'sheet',
        keywords: 'remove duplicates dedup text to columns split delimiter fixed width',
        run: () => openModal('cleanup')
      }
    ]);
    return true;
  }

  function init() {
    registerCommands();
    if (window.SDSBus && typeof window.SDSBus.emit === 'function') {
      window.SDSBus.emit('sheet:pro:ready', { version: API.version });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
;

/* === Wave 3 Final-Mile Parity Upgrade (v9.0-r6): r3_02_sheet_pivot_condfmt_charts.js === */
;
/*!
 * SDS PDF Studio v9.0-r6 — Wave 3 Feature Pack #2
 * Module: r3_02_sheet_pivot_condfmt_charts.js
 * Features:
 *   1. Interactive Pivot Table Studio (Row/Col/Value/Agg, Grand Totals, CSV Export w/ formula guard, Copy TSV)
 *   2. Conditional Formatting Rules Manager (Color Scale R-Y-G, Data Bars, GT, LT, Text Contains, Top N, Duplicate)
 *   3. Auto-Filter & Statistical Outlier Diagnostics (Multi-column filter preview + Count/Sum/Mean/Median/StdDev/Min/Max/Q1/Q3/IQR Outliers)
 * API: window.__sdsR3SheetPivot = { open(tab), close(), buildPivot(rows, cfg), getCondFmtRules(), saveCondFmtRules(rules), computeColumnStats(rows) }
 */
(function () {
  'use strict';

  if (window.__sdsR3SheetPivot && window.__sdsR3SheetPivot.__version === 'r3.2') {
    return;
  }

  const STORAGE_KEY = 'r3CondFmt';
  const META_KEY = 'sds_r3_cond_fmt_rules_v1';
  const LS_KEY = 'sds_r3_cond_fmt_rules_v1';
  const MAX_AUTO_ROWS = 2000;
  const MAX_AUTO_COLS = 64;
  const PREVIEW_ROW_LIMIT = 150;

  const RULE_TYPES = [
    { id: 'colorScale', label: 'Color Scale (Red–Yellow–Green)' },
    { id: 'dataBar', label: 'Data Bars' },
    { id: 'gt', label: 'Greater Than (>)' },
    { id: 'lt', label: 'Less Than (<)' },
    { id: 'contains', label: 'Text Contains' },
    { id: 'topN', label: 'Top N Values' },
    { id: 'duplicate', label: 'Duplicate Values' }
  ];

  const AGG_TYPES = [
    { id: 'SUM', label: 'SUM' },
    { id: 'AVERAGE', label: 'AVERAGE' },
    { id: 'COUNT', label: 'COUNT' },
    { id: 'MIN', label: 'MIN' },
    { id: 'MAX', label: 'MAX' }
  ];

  const FILTER_OPS = [
    { id: 'contains', label: 'Contains' },
    { id: 'equals', label: 'Equals' },
    { id: 'gt', label: 'Greater than' },
    { id: 'lt', label: 'Less than' },
    { id: 'nonempty', label: 'Is not empty' },
    { id: 'empty', label: 'Is empty' }
  ];

  const state = {
    isOpen: false,
    activeTab: 'pivot', // 'pivot' | 'condfmt' | 'diagnostics'
    sourceMode: 'sheet', // 'sheet' | 'paste'
    rangeInput: '',
    pasteText: '',
    sourceLabel: '',
    headers: [],
    rows: [], // array of objects { [header]: string }
    pivotCfg: {
      rowField: '',
      colField: '',
      valueField: '',
      agg: 'SUM'
    },
    lastPivot: null,
    rules: [],
    editingRuleId: null,
    filters: [], // [{ id, col, op, value }]
    globalSearch: '',
    toastTimer: null,
    hydratedFromStore: false
  };

  let styleInjected = false;
  let overlayEl = null;

  /* ------------------------------------------------------------------ */
  /* Utilities                                                          */
  /* ------------------------------------------------------------------ */

  function byId(id) {
    return document.getElementById(id);
  }

  function escHtml(val) {
    return String(val === undefined || val === null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function csvSafeCell(val) {
    const s = val === undefined || val === null ? '' : String(val);
    const isPlainNum = /^[-+]?\d+(\.\d+)?([eE][-+]?\d+)?$/.test(s.trim());
    const guarded = (!isPlainNum && /^[\s]*[=+\-@\t\r]/.test(s)) ? ("'" + s) : s;
    if (/[",\n\r]/.test(guarded)) {
      return '"' + guarded.replace(/"/g, '""') + '"';
    }
    return guarded;
  }

  function tsvSafeCell(val) {
    const s = val === undefined || val === null ? '' : String(val);
    const isPlainNum = /^[-+]?\d+(\.\d+)?([eE][-+]?\d+)?$/.test(s.trim());
    const guarded = (!isPlainNum && /^[\s]*[=+\-@\t\r]/.test(s)) ? ("'" + s) : s;
    return guarded.replace(/[\t\r\n]+/g, ' ');
  }

  function safeDownload(content, filename, mime) {
    const type = mime || 'text/csv;charset=utf-8';
    try {
      if (window.SDSExport && typeof window.SDSExport.download === 'function') {
        return window.SDSExport.download(content, filename, type);
      }
    } catch (_) {}
    try {
      if (typeof window.__sdsSafeDownload === 'function') {
        return window.__sdsSafeDownload(content, filename, type);
      }
    } catch (_) {}
    try {
      const blob = content instanceof Blob ? content : new Blob([content], { type: type });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        if (a.parentNode) a.parentNode.removeChild(a);
        try { URL.revokeObjectURL(url); } catch (_) {}
      }, 45000);
      return true;
    } catch (_) {
      return false;
    }
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () {
        return fallbackCopyText(text);
      });
    }
    return Promise.resolve(fallbackCopyText(text));
  }

  function fallbackCopyText(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (_) {
      return false;
    }
  }

  function parseNumeric(val) {
    if (typeof val === 'number') {
      return Number.isFinite(val) ? val : NaN;
    }
    if (val === undefined || val === null) return NaN;
    let s = String(val).trim();
    if (!s) return NaN;
    // Handle accounting parentheses like (1,234.56)
    let neg = false;
    if (/^\(.*\)$/.test(s)) {
      neg = true;
      s = s.slice(1, -1).trim();
    }
    // Strip currency symbols, commas, spaces
    const pct = s.endsWith('%');
    if (pct) s = s.slice(0, -1).trim();
    s = s.replace(/[$€£¥₹,\s]/g, '');
    if (!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(s)) return NaN;
    let n = Number(s);
    if (!Number.isFinite(n)) return NaN;
    if (pct) n = n / 100;
    if (neg) n = -Math.abs(n);
    return n;
  }

  function fmtNum(n) {
    if (n === undefined || n === null || !Number.isFinite(n)) return '—';
    const abs = Math.abs(n);
    if (abs >= 1e9 || (abs > 0 && abs < 1e-4)) return n.toExponential(2);
    if (Number.isInteger(n)) return n.toLocaleString('en-US');
    return n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }

  function makeId(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function showToast(msg, kind) {
    const el = byId('r3SPiv_toast');
    if (!el) return;
    el.textContent = String(msg || '');
    el.className = 'r3SPiv_toast r3SPiv_toast_show' + (kind === 'err' ? ' r3SPiv_toast_err' : kind === 'ok' ? ' r3SPiv_toast_ok' : '');
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      const cur = byId('r3SPiv_toast');
      if (cur) cur.className = 'r3SPiv_toast';
    }, 2800);
  }

  /* ------------------------------------------------------------------ */
  /* Sheet Bridge (REAL window.__sdsV6S5 API only)                      */
  /* ------------------------------------------------------------------ */

  function getBridge() {
    return window.__sdsV6S5 || null;
  }

  function getActiveWb() {
    const b = getBridge();
    if (!b || typeof b.activeWb !== 'function') return null;
    try {
      return b.activeWb() || null;
    } catch (_) {
      return null;
    }
  }

  function getSheetComputedMap(sh, st) {
    if (!st || !st.computed || typeof st.computed !== 'object') return {};
    if (sh && sh.id) {
      return (st.computed[sh.id] && typeof st.computed[sh.id] === 'object') ? st.computed[sh.id] : {};
    }
    return st.computed;
  }

  function readActiveSheetTable(rangeOverride) {
    const b = getBridge();
    if (!b || typeof b.activeSheet !== 'function' || typeof b.cellKey !== 'function') {
      return null;
    }
    let sh = null;
    let st = null;
    try {
      sh = b.activeSheet();
      st = typeof b.getState === 'function' ? b.getState() : null;
    } catch (_) {
      return null;
    }
    if (!sh) return null;

    const comp = getSheetComputedMap(sh, st);
    const cells = sh.cells && typeof sh.cells === 'object' ? sh.cells : {};

    let r1 = -1;
    let c1 = -1;
    let r2 = -1;
    let c2 = -1;

    const trimmedRange = String(rangeOverride || '').trim().toUpperCase();
    if (trimmedRange && typeof b.parseCellRef === 'function') {
      const parts = trimmedRange.split(':');
      const p1 = b.parseCellRef(parts[0].trim());
      const p2 = parts[1] ? b.parseCellRef(parts[1].trim()) : p1;
      if (p1 && p2) {
        const p1r = Number.isFinite(p1.row) ? p1.row : p1.r;
        const p2r = Number.isFinite(p2.row) ? p2.row : p2.r;
        const p1c = Number.isFinite(p1.col) ? p1.col : p1.c;
        const p2c = Number.isFinite(p2.col) ? p2.col : p2.c;
        if (Number.isFinite(p1r) && Number.isFinite(p2r) && Number.isFinite(p1c) && Number.isFinite(p2c)) {
          r1 = Math.max(0, Math.min(p1r, p2r));
          r2 = Math.min(MAX_AUTO_ROWS - 1, Math.max(p1r, p2r));
          c1 = Math.max(0, Math.min(p1c, p2c));
          c2 = Math.min(MAX_AUTO_COLS - 1, Math.max(p1c, p2c));
        }
      }
    }

    if (r1 < 0) {
      let minR = Infinity;
      let minC = Infinity;
      let maxR = -1;
      let maxC = -1;
      const seenKeys = new Set(Object.keys(cells).concat(Object.keys(comp)));
      seenKeys.forEach(function (k) {
        if (!/^\d+,\d+$/.test(k)) return;
        const val = Object.prototype.hasOwnProperty.call(comp, k) ? comp[k] : cells[k];
        if (val === undefined || val === null || String(val).trim() === '') return;
        const parts = k.split(',');
        const r = Number(parts[0]);
        const c = Number(parts[1]);
        if (r < 0 || c < 0 || r >= MAX_AUTO_ROWS || c >= MAX_AUTO_COLS) return;
        if (r < minR) minR = r;
        if (c < minC) minC = c;
        if (r > maxR) maxR = r;
        if (c > maxC) maxC = c;
      });
      if (maxR < minR || maxC < minC) return null;
      r1 = minR;
      c1 = minC;
      r2 = maxR;
      c2 = maxC;
    }

    const matrix = [];
    for (let r = r1; r <= r2; r++) {
      const row = [];
      let nonEmpty = false;
      for (let c = c1; c <= c2; c++) {
        const k = b.cellKey(r, c);
        const raw = Object.prototype.hasOwnProperty.call(comp, k) ? comp[k] : cells[k];
        const s = raw === undefined || raw === null ? '' : String(raw);
        if (s.trim() !== '') nonEmpty = true;
        row.push(s);
      }
      if (nonEmpty) matrix.push(row);
    }

    if (matrix.length < 1) return null;
    const label = (sh.name || 'Active Sheet') + (trimmedRange ? ' (' + trimmedRange + ')' : ' (Auto-detected range)');
    return tableMatrixToData(matrix, label);
  }

  /* ------------------------------------------------------------------ */
  /* CSV / TSV Parser                                                   */
  /* ------------------------------------------------------------------ */

  function parseDelimitedText(text) {
    const src = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    if (!src) return [];
    const firstLine = src.split('\n')[0] || '';
    const tabCount = (firstLine.match(/\t/g) || []).length;
    const commaCount = (firstLine.match(/,/g) || []).length;
    const delim = tabCount > commaCount ? '\t' : ',';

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
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === delim) {
          row.push(field.trim());
          field = '';
        } else if (ch === '\n') {
          row.push(field.trim());
          if (row.some(function (cell) { return cell !== ''; })) rows.push(row);
          row = [];
          field = '';
        } else {
          field += ch;
        }
      }
    }
    row.push(field.trim());
    if (row.some(function (cell) { return cell !== ''; })) rows.push(row);
    return rows;
  }

  function tableMatrixToData(matrix, label) {
    if (!Array.isArray(matrix) || !matrix.length) {
      return { headers: [], rows: [], label: label || 'Empty' };
    }
    const maxCols = matrix.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
    const rawHeaders = matrix[0];
    const headers = [];
    const used = Object.create(null);
    for (let c = 0; c < maxCols; c++) {
      let h = rawHeaders[c] !== undefined && String(rawHeaders[c]).trim() !== ''
        ? String(rawHeaders[c]).trim()
        : 'Column ' + (c + 1);
      if (used[h]) {
        let idx = 2;
        while (used[h + ' (' + idx + ')']) idx++;
        h = h + ' (' + idx + ')';
      }
      used[h] = true;
      headers.push(h);
    }
    const rows = [];
    for (let r = 1; r < matrix.length; r++) {
      const obj = {};
      const srcRow = matrix[r];
      for (let c = 0; c < headers.length; c++) {
        obj[headers[c]] = srcRow[c] !== undefined && srcRow[c] !== null ? String(srcRow[c]) : '';
      }
      rows.push(obj);
    }
    return { headers: headers, rows: rows, label: label || 'Table' };
  }

  function normalizeRowsInput(rows) {
    if (!Array.isArray(rows) || !rows.length) {
      return { headers: [], rows: [] };
    }
    if (Array.isArray(rows[0])) {
      const parsed = tableMatrixToData(rows, 'Array');
      return { headers: parsed.headers, rows: parsed.rows };
    }
    const headerSet = new Set();
    rows.forEach(function (r) {
      if (r && typeof r === 'object') {
        Object.keys(r).forEach(function (k) { headerSet.add(k); });
      }
    });
    const headers = Array.from(headerSet);
    const normalized = rows.map(function (r) {
      const obj = {};
      headers.forEach(function (h) {
        const v = r && Object.prototype.hasOwnProperty.call(r, h) ? r[h] : '';
        obj[h] = v === undefined || v === null ? '' : v;
      });
      return obj;
    });
    return { headers: headers, rows: normalized };
  }

  function getSampleCsv() {
    return [
      'Region,Product,Quarter,Units,Revenue,Discount',
      'North,Alpha,Q1,120,14400,5%',
      'North,Beta,Q1,85,12750,0%',
      'South,Alpha,Q1,95,11400,10%',
      'South,Gamma,Q1,60,9600,0%',
      'East,Beta,Q2,140,21000,5%',
      'East,Alpha,Q2,110,13200,0%',
      'West,Gamma,Q2,260,41600,15%',
      'West,Alpha,Q2,70,8400,5%',
      'North,Alpha,Q2,135,16200,0%',
      'South,Beta,Q2,80,12000,5%',
      'East,Gamma,Q3,75,12000,0%',
      'West,Beta,Q3,155,23250,10%',
      'North,Gamma,Q3,65,10400,0%',
      'South,Alpha,Q3,90,10800,5%'
    ].join('\n');
  }

  /* ------------------------------------------------------------------ */
  /* Feature 1: Pivot Engine                                            */
  /* ------------------------------------------------------------------ */

  function aggregateValues(nums, countAll, agg) {
    const mode = String(agg || 'SUM').toUpperCase();
    if (mode === 'COUNT') return countAll;
    if (!nums.length) return null;
    if (mode === 'SUM') {
      return nums.reduce(function (a, b) { return a + b; }, 0);
    }
    if (mode === 'AVERAGE') {
      return nums.reduce(function (a, b) { return a + b; }, 0) / nums.length;
    }
    if (mode === 'MIN') {
      let m = nums[0];
      for (let i = 1; i < nums.length; i++) if (nums[i] < m) m = nums[i];
      return m;
    }
    if (mode === 'MAX') {
      let m = nums[0];
      for (let i = 1; i < nums.length; i++) if (nums[i] > m) m = nums[i];
      return m;
    }
    return nums.reduce(function (a, b) { return a + b; }, 0);
  }

  function buildPivot(rowsInput, cfg) {
    const norm = normalizeRowsInput(rowsInput);
    const headers = norm.headers;
    const rows = norm.rows;
    const conf = cfg && typeof cfg === 'object' ? cfg : {};
    const rowField = conf.rowField || headers[0] || '';
    const colField = conf.colField && conf.colField !== rowField ? conf.colField : '';
    const valueField = conf.valueField || headers[headers.length - 1] || rowField;
    const agg = String(conf.agg || 'SUM').toUpperCase();

    const rowKeySet = new Set();
    const colKeySet = new Set();
    const buckets = Object.create(null); // rowKey -> colKey -> { nums: [], count: 0 }
    const rowAll = Object.create(null);  // rowKey -> { nums: [], count: 0 }
    const colAll = Object.create(null);  // colKey -> { nums: [], count: 0 }
    const grandBucket = { nums: [], count: 0 };

    rows.forEach(function (r) {
      const rv = r[rowField];
      const rk = (rv === undefined || rv === null || String(rv).trim() === '') ? '(Blank)' : String(rv).trim();
      const cv = colField ? r[colField] : 'Total';
      const ck = colField
        ? ((cv === undefined || cv === null || String(cv).trim() === '') ? '(Blank)' : String(cv).trim())
        : 'Value';

      rowKeySet.add(rk);
      colKeySet.add(ck);

      if (!buckets[rk]) buckets[rk] = Object.create(null);
      if (!buckets[rk][ck]) buckets[rk][ck] = { nums: [], count: 0 };
      if (!rowAll[rk]) rowAll[rk] = { nums: [], count: 0 };
      if (!colAll[ck]) colAll[ck] = { nums: [], count: 0 };

      const rawVal = r[valueField];
      const isNonEmpty = rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== '';
      const num = parseNumeric(rawVal);

      if (isNonEmpty) {
        buckets[rk][ck].count++;
        rowAll[rk].count++;
        colAll[ck].count++;
        grandBucket.count++;
      }
      if (Number.isFinite(num)) {
        buckets[rk][ck].nums.push(num);
        rowAll[rk].nums.push(num);
        colAll[ck].nums.push(num);
        grandBucket.nums.push(num);
      }
    });

    const rowKeys = Array.from(rowKeySet).sort(function (a, b) {
      return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
    });
    const colKeys = Array.from(colKeySet).sort(function (a, b) {
      return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
    });

    const matrix = Object.create(null);
    const rowTotals = Object.create(null);
    const colTotals = Object.create(null);

    rowKeys.forEach(function (rk) {
      matrix[rk] = Object.create(null);
      colKeys.forEach(function (ck) {
        const b = buckets[rk] && buckets[rk][ck];
        matrix[rk][ck] = b ? aggregateValues(b.nums, b.count, agg) : null;
      });
      rowTotals[rk] = aggregateValues(rowAll[rk].nums, rowAll[rk].count, agg);
    });

    colKeys.forEach(function (ck) {
      colTotals[ck] = aggregateValues(colAll[ck].nums, colAll[ck].count, agg);
    });

    const grandTotal = aggregateValues(grandBucket.nums, grandBucket.count, agg);

    // Export matrices (CSV with formula injection guard & TSV)
    const headerLabel = rowField + (colField ? ' / ' + colField : '') + ' (' + agg + ' of ' + valueField + ')';
    const csvHeader = [headerLabel].concat(colField ? colKeys.concat(['Grand Total']) : [agg + ' of ' + valueField]);
    const csvLines = [csvHeader.map(csvSafeCell).join(',')];
    const tsvLines = [csvHeader.map(tsvSafeCell).join('\t')];

    rowKeys.forEach(function (rk) {
      const vals = colField
        ? colKeys.map(function (ck) { return matrix[rk][ck] === null ? '' : matrix[rk][ck]; }).concat([rowTotals[rk] === null ? '' : rowTotals[rk]])
        : [rowTotals[rk] === null ? '' : rowTotals[rk]];
      const line = [rk].concat(vals);
      csvLines.push(line.map(csvSafeCell).join(','));
      tsvLines.push(line.map(tsvSafeCell).join('\t'));
    });

    const totalLine = ['Grand Total'].concat(
      colField
        ? colKeys.map(function (ck) { return colTotals[ck] === null ? '' : colTotals[ck]; }).concat([grandTotal === null ? '' : grandTotal])
        : [grandTotal === null ? '' : grandTotal]
    );
    csvLines.push(totalLine.map(csvSafeCell).join(','));
    tsvLines.push(totalLine.map(tsvSafeCell).join('\t'));

    return {
      rowField: rowField,
      colField: colField,
      valueField: valueField,
      agg: agg,
      rowKeys: rowKeys,
      colKeys: colKeys,
      matrix: matrix,
      rowTotals: rowTotals,
      colTotals: colTotals,
      grandTotal: grandTotal,
      csv: csvLines.join('\r\n'),
      tsv: tsvLines.join('\n')
    };
  }

  /* ------------------------------------------------------------------ */
  /* Feature 2: Conditional Formatting Persistence & Evaluation         */
  /* ------------------------------------------------------------------ */

  function sanitizeRules(rules) {
    if (!Array.isArray(rules)) return [];
    const allowed = new Set(RULE_TYPES.map(function (t) { return t.id; }));
    return rules
      .filter(function (r) { return r && typeof r === 'object' && allowed.has(r.type); })
      .map(function (r) {
        return {
          id: String(r.id || makeId('cf')),
          type: String(r.type),
          col: String(r.col || ''),
          value: r.value !== undefined && r.value !== null ? String(r.value) : '',
          color: /^#[0-9a-fA-F]{6}$/.test(String(r.color || '')) ? String(r.color) : '#2563eb',
          enabled: r.enabled !== false
        };
      });
  }

  function getCondFmtRules() {
    const wb = getActiveWb();
    if (wb && Array.isArray(wb[STORAGE_KEY])) {
      return sanitizeRules(wb[STORAGE_KEY]);
    }
    if (state.rules && state.rules.length) {
      return sanitizeRules(state.rules);
    }
    try {
      const raw = window.localStorage.getItem(LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return sanitizeRules(parsed);
      }
    } catch (_) {}
    return [];
  }

  function saveCondFmtRules(rules) {
    const clean = sanitizeRules(rules);
    state.rules = clean;
    let saved = false;

    state.rulesDirty = true;
    const wb = getActiveWb();
    if (wb && typeof wb === 'object') {
      try {
        wb[STORAGE_KEY] = clean;
        const b = getBridge();
        if (b && typeof b.scheduleSave === 'function') b.scheduleSave();
        saved = true;
      } catch (_) {}
    }

    try {
      if (window.SDSStore && typeof window.SDSStore.put === 'function') {
        Promise.resolve(
          window.SDSStore.put('meta', { key: META_KEY, value: clean, updatedAt: Date.now() })
        ).catch(function () {});
        saved = true;
      }
    } catch (_) {}

    try {
      window.localStorage.setItem(LS_KEY, JSON.stringify(clean));
      saved = true;
    } catch (_) {}

    return saved;
  }

  function hydrateCondFmtFromStoreAsync() {
    if (state.hydratedFromStore) return;
    state.hydratedFromStore = true;
    if (!window.SDSStore || typeof window.SDSStore.get !== 'function') return;
    try {
      const res = window.SDSStore.get('meta', META_KEY);
      if (res && typeof res.then === 'function') {
        res.then(function (rec) {
          const val = rec && Array.isArray(rec.value) ? rec.value : (Array.isArray(rec) ? rec : null);
          if (!state.rulesDirty && val && (!state.rules || !state.rules.length)) {
            state.rules = sanitizeRules(val);
            const wb = getActiveWb();
            if (wb && !Array.isArray(wb[STORAGE_KEY])) wb[STORAGE_KEY] = state.rules;
            if (state.isOpen && state.activeTab === 'condfmt') renderTabBody();
          }
        }).catch(function () {});
      }
    } catch (_) {}
  }

  function lerpColorRYG(t) {
    const clamped = Math.max(0, Math.min(1, t));
    // Red (239,68,68) -> Yellow (250,204,21) -> Green (34,197,94)
    let r;
    let g;
    let b;
    if (clamped < 0.5) {
      const k = clamped * 2;
      r = Math.round(254 + (254 - 254) * k);
      g = Math.round(202 + (240 - 202) * k);
      b = Math.round(202 + (138 - 202) * k);
    } else {
      const k = (clamped - 0.5) * 2;
      r = Math.round(254 + (187 - 254) * k);
      g = Math.round(240 + (247 - 240) * k);
      b = Math.round(138 + (208 - 138) * k);
    }
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function buildCondFmtContext(rows, rules) {
    const colMeta = Object.create(null);
    const activeRules = (rules || []).filter(function (r) { return r && r.enabled; });
    activeRules.forEach(function (rule) {
      const col = rule.col;
      if (!col || colMeta[col]) return;
      const nums = [];
      const counts = Object.create(null);
      rows.forEach(function (row) {
        const raw = row[col];
        const s = raw === undefined || raw === null ? '' : String(raw).trim();
        if (s !== '') counts[s.toLowerCase()] = (counts[s.toLowerCase()] || 0) + 1;
        const n = parseNumeric(raw);
        if (Number.isFinite(n)) nums.push(n);
      });
      nums.sort(function (a, b) { return a - b; });
      colMeta[col] = {
        min: nums.length ? nums[0] : NaN,
        max: nums.length ? nums[nums.length - 1] : NaN,
        sortedDesc: nums.slice().reverse(),
        counts: counts
      };
    });
    return { activeRules: activeRules, colMeta: colMeta };
  }

  function getCellStyleForRules(col, rawVal, ctx) {
    const styles = [];
    const s = rawVal === undefined || rawVal === null ? '' : String(rawVal).trim();
    const sLower = s.toLowerCase();
    const n = parseNumeric(rawVal);
    const meta = ctx.colMeta[col];

    for (let i = 0; i < ctx.activeRules.length; i++) {
      const rule = ctx.activeRules[i];
      if (rule.col !== col) continue;

      if (rule.type === 'colorScale' && Number.isFinite(n) && meta && Number.isFinite(meta.min) && Number.isFinite(meta.max)) {
        const span = meta.max - meta.min;
        const t = span === 0 ? 0.5 : (n - meta.min) / span;
        styles.push('background:' + lerpColorRYG(t) + ';color:#0f172a;font-weight:600;');
      } else if (rule.type === 'dataBar' && Number.isFinite(n) && meta && Number.isFinite(meta.max)) {
        const minBase = Math.min(0, Number.isFinite(meta.min) ? meta.min : 0);
        const span = meta.max - minBase;
        const pct = span > 0 ? Math.max(0, Math.min(100, ((n - minBase) / span) * 100)) : 50;
        const colHex = rule.color || '#2563eb';
        styles.push(
          'background:linear-gradient(90deg,' + colHex + '33 ' + pct.toFixed(1) + '%,transparent ' + pct.toFixed(1) + '%);' +
          'color:#0f172a;font-weight:600;'
        );
      } else if (rule.type === 'gt' && Number.isFinite(n)) {
        const thr = parseNumeric(rule.value);
        if (Number.isFinite(thr) && n > thr) {
          styles.push('background:#dcfce7;color:#14532d;font-weight:600;border-left:3px solid ' + (rule.color || '#16a34a') + ';');
        }
      } else if (rule.type === 'lt' && Number.isFinite(n)) {
        const thr = parseNumeric(rule.value);
        if (Number.isFinite(thr) && n < thr) {
          styles.push('background:#fee2e2;color:#7f1d1d;font-weight:600;border-left:3px solid ' + (rule.color || '#dc2626') + ';');
        }
      } else if (rule.type === 'contains' && rule.value !== '') {
        if (sLower.indexOf(String(rule.value).toLowerCase()) !== -1) {
          styles.push('background:#fef3c7;color:#78350f;font-weight:600;border-left:3px solid ' + (rule.color || '#d97706') + ';');
        }
      } else if (rule.type === 'topN' && Number.isFinite(n) && meta && meta.sortedDesc.length) {
        const topN = Math.max(1, Math.floor(Number(rule.value) || 3));
        const cutoffIdx = Math.min(topN - 1, meta.sortedDesc.length - 1);
        const cutoff = meta.sortedDesc[cutoffIdx];
        if (n >= cutoff) {
          styles.push('background:#dbeafe;color:#1e3a8a;font-weight:700;border-left:3px solid ' + (rule.color || '#2563eb') + ';');
        }
      } else if (rule.type === 'duplicate' && s !== '' && meta && (meta.counts[sLower] || 0) > 1) {
        styles.push('background:#fce7f3;color:#831843;font-weight:600;border-left:3px solid ' + (rule.color || '#db2777') + ';');
      }
    }
    return styles.join('');
  }

  /* ------------------------------------------------------------------ */
  /* Feature 3: Auto-Filter & Statistical Outlier Diagnostics           */
  /* ------------------------------------------------------------------ */

  function quantileSorted(sorted, q) {
    if (!sorted.length) return NaN;
    const pos = (sorted.length - 1) * q;
    const base = Math.floor(pos);
    const rest = pos - base;
    if (sorted[base + 1] !== undefined) {
      return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
    }
    return sorted[base];
  }

  function computeColumnStats(rowsInput) {
    const norm = normalizeRowsInput(rowsInput);
    const headers = norm.headers;
    const rows = norm.rows;
    const results = [];

    headers.forEach(function (col) {
      let count = 0;
      const nums = [];
      rows.forEach(function (r) {
        const raw = r[col];
        if (raw !== undefined && raw !== null && String(raw).trim() !== '') {
          count++;
        }
        const n = parseNumeric(raw);
        if (Number.isFinite(n)) nums.push(n);
      });

      const nCount = nums.length;
      if (nCount === 0) {
        results.push({
          column: col,
          count: count,
          numericCount: 0,
          sum: null,
          mean: null,
          median: null,
          stdDev: null,
          min: null,
          max: null,
          q1: null,
          q3: null,
          iqr: null,
          outlierCount: 0,
          outliers: []
        });
        return;
      }

      const sorted = nums.slice().sort(function (a, b) { return a - b; });
      const sum = sorted.reduce(function (a, b) { return a + b; }, 0);
      const mean = sum / nCount;
      const median = quantileSorted(sorted, 0.5);
      const q1 = quantileSorted(sorted, 0.25);
      const q3 = quantileSorted(sorted, 0.75);
      const iqr = q3 - q1;
      const variance = nCount > 1
        ? sorted.reduce(function (acc, v) { return acc + (v - mean) * (v - mean); }, 0) / (nCount - 1)
        : 0;
      const stdDev = Math.sqrt(variance);
      const lowerFence = q1 - 1.5 * iqr;
      const upperFence = q3 + 1.5 * iqr;
      const outliers = sorted.filter(function (v) { return v < lowerFence || v > upperFence; });

      results.push({
        column: col,
        count: count,
        numericCount: nCount,
        sum: sum,
        mean: mean,
        median: median,
        stdDev: stdDev,
        min: sorted[0],
        max: sorted[nCount - 1],
        q1: q1,
        q3: q3,
        iqr: iqr,
        outlierCount: outliers.length,
        outliers: outliers
      });
    });

    return results;
  }

  function applyFilters(rows, filters, globalSearch) {
    const q = String(globalSearch || '').trim().toLowerCase();
    const activeFilters = (filters || []).filter(function (f) { return f && f.col; });
    return rows.filter(function (row) {
      if (q) {
        const hit = state.headers.some(function (h) {
          return String(row[h] === undefined || row[h] === null ? '' : row[h]).toLowerCase().indexOf(q) !== -1;
        });
        if (!hit) return false;
      }
      for (let i = 0; i < activeFilters.length; i++) {
        const f = activeFilters[i];
        const raw = row[f.col];
        const s = raw === undefined || raw === null ? '' : String(raw).trim();
        const fv = String(f.value || '').trim();
        if (f.op === 'nonempty' && s === '') return false;
        if (f.op === 'empty' && s !== '') return false;
        if (f.op === 'contains' && fv !== '' && s.toLowerCase().indexOf(fv.toLowerCase()) === -1) return false;
        if (f.op === 'equals' && fv !== '' && s.toLowerCase() !== fv.toLowerCase()) return false;
        if (f.op === 'gt' && fv !== '') {
          const n = parseNumeric(s);
          const t = parseNumeric(fv);
          if (!Number.isFinite(n) || !Number.isFinite(t) || !(n > t)) return false;
        }
        if (f.op === 'lt' && fv !== '') {
          const n = parseNumeric(s);
          const t = parseNumeric(fv);
          if (!Number.isFinite(n) || !Number.isFinite(t) || !(n < t)) return false;
        }
      }
      return true;
    });
  }

  /* ------------------------------------------------------------------ */
  /* Data Loading & Sync                                                */
  /* ------------------------------------------------------------------ */

  function ensureDefaultPivotFields() {
    if (!state.headers.length) return;
    if (!state.pivotCfg.rowField || state.headers.indexOf(state.pivotCfg.rowField) === -1) {
      state.pivotCfg.rowField = state.headers[0];
    }
    if (state.pivotCfg.colField && state.headers.indexOf(state.pivotCfg.colField) === -1) {
      state.pivotCfg.colField = '';
    }
    if (!state.pivotCfg.valueField || state.headers.indexOf(state.pivotCfg.valueField) === -1) {
      // Pick first numeric-heavy column, else last column
      let pick = state.headers[state.headers.length - 1];
      for (let i = state.headers.length - 1; i >= 0; i--) {
        const col = state.headers[i];
        const numericHits = state.rows.filter(function (r) { return Number.isFinite(parseNumeric(r[col])); }).length;
        if (numericHits > 0) {
          pick = col;
          break;
        }
      }
      state.pivotCfg.valueField = pick;
    }
  }

  function loadDataFromSheet() {
    const data = readActiveSheetTable(state.rangeInput);
    if (data && data.headers.length) {
      state.headers = data.headers;
      state.rows = data.rows;
      state.sourceLabel = data.label + ' — ' + data.rows.length + ' rows';
      ensureDefaultPivotFields();
      return true;
    }
    return false;
  }

  function loadDataFromPaste(text) {
    const matrix = parseDelimitedText(text);
    const data = tableMatrixToData(matrix, 'Pasted CSV/TSV');
    if (data.headers.length) {
      state.headers = data.headers;
      state.rows = data.rows;
      state.sourceLabel = data.label + ' — ' + data.rows.length + ' rows';
      ensureDefaultPivotFields();
      return true;
    }
    state.headers = [];
    state.rows = [];
    state.sourceLabel = 'No valid CSV/TSV rows';
    return false;
  }

  function loadInitialData() {
    if (state.sourceMode === 'sheet') {
      if (loadDataFromSheet()) return;
      if (state.pasteText.trim()) {
        state.sourceMode = 'paste';
        loadDataFromPaste(state.pasteText);
        return;
      }
    } else if (state.pasteText.trim()) {
      loadDataFromPaste(state.pasteText);
      return;
    }
    // Leave empty with helpful prompt or user can click "Load Sample"
    state.headers = [];
    state.rows = [];
    state.sourceLabel = 'No active sheet data detected — paste CSV/TSV or click Load Sample';
  }

  /* ------------------------------------------------------------------ */
  /* CSS Injection (Solid overlay, NO backdrop-blur, 100dvh, r3SPiv_)   */
  /* ------------------------------------------------------------------ */

  function injectStyles() {
    if (styleInjected || byId('r3SPiv_styles')) {
      styleInjected = true;
      return;
    }
    styleInjected = true;
    const style = document.createElement('style');
    style.id = 'r3SPiv_styles';
    style.textContent = [
      '.r3SPiv_overlay{position:fixed;inset:0;z-index:99980;background:rgba(15,23,42,0.74);display:none;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;}',
      '.r3SPiv_overlay.r3SPiv_open{display:flex;}',
      '.r3SPiv_modal{width:min(1160px,100%);height:min(92dvh,880px);max-height:100dvh;background:#ffffff;color:#0f172a;border-radius:14px;border:1px solid #cbd5e1;box-shadow:0 24px 64px rgba(15,23,42,0.38);display:flex;flex-direction:column;overflow:hidden;}',
      '.r3SPiv_header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:#0f172a;color:#f8fafc;flex-shrink:0;}',
      '.r3SPiv_title_wrap{display:flex;flex-direction:column;gap:2px;min-width:0;}',
      '.r3SPiv_title{font-size:16px;font-weight:700;letter-spacing:-0.01em;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.r3SPiv_subtitle{font-size:12px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.r3SPiv_close{min-width:40px;min-height:40px;border:1px solid #475569;background:#1e293b;color:#f8fafc;border-radius:8px;font-size:18px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}',
      '.r3SPiv_close:hover{background:#334155;}',
      '.r3SPiv_sourcebar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 16px;background:#f1f5f9;border-bottom:1px solid #e2e8f0;flex-shrink:0;}',
      '.r3SPiv_src_toggle{display:inline-flex;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;background:#ffffff;}',
      '.r3SPiv_src_btn{min-height:40px;padding:0 12px;border:0;background:transparent;color:#334155;font-size:13px;font-weight:600;cursor:pointer;}',
      '.r3SPiv_src_btn.r3SPiv_active{background:#0f172a;color:#ffffff;}',
      '.r3SPiv_range_inp{min-height:40px;width:128px;padding:0 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;background:#ffffff;color:#0f172a;box-sizing:border-box;}',
      '.r3SPiv_src_info{font-size:12px;color:#475569;margin-left:auto;}',
      '.r3SPiv_paste_wrap{padding:10px 16px;background:#f8fafc;border-bottom:1px solid #e2e8f0;display:flex;flex-direction:column;gap:8px;flex-shrink:0;}',
      '.r3SPiv_paste_ta{width:100%;min-height:84px;max-height:140px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#0f172a;background:#ffffff;box-sizing:border-box;resize:vertical;}',
      '.r3SPiv_tabs{display:flex;gap:6px;padding:8px 16px 0;background:#ffffff;border-bottom:1px solid #e2e8f0;flex-shrink:0;overflow-x:auto;}',
      '.r3SPiv_tab{min-height:42px;padding:0 16px;border:1px solid transparent;border-bottom:2px solid transparent;background:transparent;color:#475569;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap;border-radius:8px 8px 0 0;}',
      '.r3SPiv_tab:hover{background:#f8fafc;color:#0f172a;}',
      '.r3SPiv_tab.r3SPiv_active{color:#1d4ed8;border-bottom-color:#1d4ed8;background:#eff6ff;}',
      '.r3SPiv_body{flex:1;overflow-y:auto;padding:14px 16px 20px;display:flex;flex-direction:column;gap:14px;background:#f8fafc;}',
      '.r3SPiv_card{background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:10px;}',
      '.r3SPiv_card_title{font-size:13px;font-weight:700;color:#0f172a;margin:0;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.r3SPiv_row{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;}',
      '.r3SPiv_field{display:flex;flex-direction:column;gap:4px;min-width:140px;flex:1 1 150px;}',
      '.r3SPiv_label{font-size:12px;font-weight:600;color:#475569;}',
      '.r3SPiv_select,.r3SPiv_input{min-height:40px;padding:0 10px;border:1px solid #cbd5e1;border-radius:8px;background:#ffffff;color:#0f172a;box-sizing:border-box;width:100%;}',
      '.r3SPiv_select{font-size:13px;}',
      '.r3SPiv_input{font-size:13px;}',
      '.r3SPiv_color{min-height:40px;width:54px;padding:3px;border:1px solid #cbd5e1;border-radius:8px;background:#ffffff;cursor:pointer;box-sizing:border-box;}',
      '.r3SPiv_btn{min-height:40px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#ffffff;color:#0f172a;font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;}',
      '.r3SPiv_btn:hover{background:#f1f5f9;}',
      '.r3SPiv_btn_primary{background:#1d4ed8;border-color:#1d4ed8;color:#ffffff;}',
      '.r3SPiv_btn_primary:hover{background:#1e40af;}',
      '.r3SPiv_btn_danger{color:#b91c1c;border-color:#fecaca;background:#fef2f2;}',
      '.r3SPiv_btn_danger:hover{background:#fee2e2;}',
      '.r3SPiv_table_wrap{width:100%;overflow:auto;border:1px solid #e2e8f0;border-radius:8px;background:#ffffff;max-height:420px;}',
      '.r3SPiv_table{width:100%;border-collapse:collapse;font-size:12.5px;}',
      '.r3SPiv_table th,.r3SPiv_table td{padding:8px 10px;border-bottom:1px solid #e2e8f0;border-right:1px solid #f1f5f9;text-align:left;white-space:nowrap;}',
      '.r3SPiv_table th{position:sticky;top:0;background:#f1f5f9;color:#0f172a;font-weight:700;z-index:2;}',
      '.r3SPiv_table td.r3SPiv_num,.r3SPiv_table th.r3SPiv_num{text-align:right;font-variant-numeric:tabular-nums;}',
      '.r3SPiv_table tr.r3SPiv_total_row td{background:#e2e8f0;font-weight:700;color:#0f172a;position:sticky;bottom:0;}',
      '.r3SPiv_table td.r3SPiv_row_total{background:#f1f5f9;font-weight:700;}',
      '.r3SPiv_table td.r3SPiv_row_key{background:#f8fafc;font-weight:600;position:sticky;left:0;z-index:1;}',
      '.r3SPiv_rule_list{display:flex;flex-direction:column;gap:8px;}',
      '.r3SPiv_rule_item{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 10px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;}',
      '.r3SPiv_badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#dbeafe;color:#1e40af;}',
      '.r3SPiv_badge_warn{background:#fee2e2;color:#991b1b;}',
      '.r3SPiv_badge_ok{background:#dcfce7;color:#166534;}',
      '.r3SPiv_empty{padding:24px;text-align:center;color:#64748b;font-size:13px;}',
      '.r3SPiv_toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#0f172a;color:#ffffff;padding:10px 16px;border-radius:8px;font-size:13px;font-weight:600;z-index:99999;display:none;box-shadow:0 8px 24px rgba(15,23,42,0.35);max-width:90vw;}',
      '.r3SPiv_toast.r3SPiv_toast_show{display:block;}',
      '.r3SPiv_toast.r3SPiv_toast_ok{background:#166534;}',
      '.r3SPiv_toast.r3SPiv_toast_err{background:#991b1b;}',
      '@media (pointer: coarse){.r3SPiv_input,.r3SPiv_range_inp,.r3SPiv_paste_ta{font-size:16px !important;}}',
      '@media (max-width: 640px){.r3SPiv_overlay{padding:0;}.r3SPiv_modal{height:100dvh;border-radius:0;}.r3SPiv_src_info{width:100%;margin-left:0;}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------ */
  /* DOM Construction & Rendering                                       */
  /* ------------------------------------------------------------------ */

  function ensureModal() {
    if (overlayEl && document.body.contains(overlayEl)) return overlayEl;
    injectStyles();

    overlayEl = document.createElement('div');
    overlayEl.id = 'r3SPiv_overlay';
    overlayEl.className = 'r3SPiv_overlay';
    overlayEl.setAttribute('role', 'dialog');
    overlayEl.setAttribute('aria-modal', 'true');
    overlayEl.setAttribute('aria-label', 'Sheet Pivot, Conditional Formatting & Diagnostics Studio');
    overlayEl.innerHTML = [
      '<div class="r3SPiv_modal" id="r3SPiv_modal">',
      '  <div class="r3SPiv_header">',
      '    <div class="r3SPiv_title_wrap">',
      '      <h2 class="r3SPiv_title">Pivot, Conditional Formatting &amp; Column Diagnostics</h2>',
      '      <div class="r3SPiv_subtitle" id="r3SPiv_subtitle">Interactive analytics over the active sheet or pasted CSV/TSV</div>',
      '    </div>',
      '    <button type="button" class="r3SPiv_close" id="r3SPiv_closeBtn" aria-label="Close">&times;</button>',
      '  </div>',
      '  <div class="r3SPiv_sourcebar">',
      '    <div class="r3SPiv_src_toggle">',
      '      <button type="button" class="r3SPiv_src_btn" id="r3SPiv_srcSheetBtn">Active Sheet</button>',
      '      <button type="button" class="r3SPiv_src_btn" id="r3SPiv_srcPasteBtn">Paste CSV/TSV</button>',
      '    </div>',
      '    <input type="text" class="r3SPiv_range_inp" id="r3SPiv_rangeInp" placeholder="Range e.g. A1:F50" aria-label="Optional sheet range">',
      '    <button type="button" class="r3SPiv_btn" id="r3SPiv_refreshBtn">Load / Refresh</button>',
      '    <button type="button" class="r3SPiv_btn" id="r3SPiv_sampleBtn">Load Sample</button>',
      '    <span class="r3SPiv_src_info" id="r3SPiv_srcInfo"></span>',
      '  </div>',
      '  <div class="r3SPiv_paste_wrap" id="r3SPiv_pasteWrap" style="display:none;">',
      '    <textarea class="r3SPiv_paste_ta" id="r3SPiv_pasteTa" placeholder="Paste CSV or TSV data with header row here..."></textarea>',
      '    <div class="r3SPiv_row" style="justify-content:flex-end;">',
      '      <button type="button" class="r3SPiv_btn r3SPiv_btn_primary" id="r3SPiv_applyPasteBtn">Parse Pasted Data</button>',
      '    </div>',
      '  </div>',
      '  <div class="r3SPiv_tabs" role="tablist">',
      '    <button type="button" class="r3SPiv_tab" role="tab" data-tab="pivot" id="r3SPiv_tabPivot">Pivot Table Studio</button>',
      '    <button type="button" class="r3SPiv_tab" role="tab" data-tab="condfmt" id="r3SPiv_tabCondFmt">Conditional Formatting</button>',
      '    <button type="button" class="r3SPiv_tab" role="tab" data-tab="diagnostics" id="r3SPiv_tabDiag">Auto-Filter &amp; Outlier Diagnostics</button>',
      '  </div>',
      '  <div class="r3SPiv_body" id="r3SPiv_body"></div>',
      '</div>',
      '<div class="r3SPiv_toast" id="r3SPiv_toast" role="status" aria-live="polite"></div>'
    ].join('\n');

    document.body.appendChild(overlayEl);

    overlayEl.addEventListener('click', function (e) {
      if (e.target === overlayEl) close();
    });

    byId('r3SPiv_closeBtn').addEventListener('click', close);

    byId('r3SPiv_srcSheetBtn').addEventListener('click', function () {
      state.sourceMode = 'sheet';
      const ok = loadDataFromSheet();
      if (!ok) showToast('No active sheet data found. Try Paste CSV/TSV or Load Sample.', 'err');
      else showToast('Loaded data from active sheet.', 'ok');
      renderChrome();
      renderTabBody();
    });

    byId('r3SPiv_srcPasteBtn').addEventListener('click', function () {
      state.sourceMode = 'paste';
      renderChrome();
      if (state.pasteText.trim()) {
        loadDataFromPaste(state.pasteText);
        renderTabBody();
      }
    });

    byId('r3SPiv_refreshBtn').addEventListener('click', function () {
      state.rangeInput = byId('r3SPiv_rangeInp').value.trim();
      if (state.sourceMode === 'sheet') {
        const ok = loadDataFromSheet();
        showToast(ok ? 'Active sheet refreshed.' : 'No data found in active sheet/range.', ok ? 'ok' : 'err');
      } else {
        state.pasteText = byId('r3SPiv_pasteTa').value;
        const ok = loadDataFromPaste(state.pasteText);
        showToast(ok ? 'Parsed pasted CSV/TSV.' : 'No valid CSV/TSV rows found.', ok ? 'ok' : 'err');
      }
      renderChrome();
      renderTabBody();
    });

    byId('r3SPiv_sampleBtn').addEventListener('click', function () {
      state.sourceMode = 'paste';
      state.pasteText = getSampleCsv();
      byId('r3SPiv_pasteTa').value = state.pasteText;
      loadDataFromPaste(state.pasteText);
      showToast('Loaded 14-row sales sample dataset.', 'ok');
      renderChrome();
      renderTabBody();
    });

    byId('r3SPiv_applyPasteBtn').addEventListener('click', function () {
      state.pasteText = byId('r3SPiv_pasteTa').value;
      const ok = loadDataFromPaste(state.pasteText);
      showToast(ok ? 'Parsed ' + state.rows.length + ' rows.' : 'Paste valid CSV/TSV with a header row.', ok ? 'ok' : 'err');
      renderChrome();
      renderTabBody();
    });

    ['r3SPiv_tabPivot', 'r3SPiv_tabCondFmt', 'r3SPiv_tabDiag'].forEach(function (tid) {
      byId(tid).addEventListener('click', function () {
        state.activeTab = this.getAttribute('data-tab');
        renderChrome();
        renderTabBody();
      });
    });

    document.addEventListener('keydown', function (e) {
      if (state.isOpen && e.key === 'Escape') close();
    });

    return overlayEl;
  }

  function renderChrome() {
    const isSheet = state.sourceMode === 'sheet';
    byId('r3SPiv_srcSheetBtn').className = 'r3SPiv_src_btn' + (isSheet ? ' r3SPiv_active' : '');
    byId('r3SPiv_srcPasteBtn').className = 'r3SPiv_src_btn' + (!isSheet ? ' r3SPiv_active' : '');
    byId('r3SPiv_rangeInp').style.display = isSheet ? '' : 'none';
    byId('r3SPiv_pasteWrap').style.display = isSheet ? 'none' : 'flex';
    byId('r3SPiv_srcInfo').textContent = state.sourceLabel || '';

    ['pivot', 'condfmt', 'diagnostics'].forEach(function (tabId) {
      const btnId = tabId === 'pivot' ? 'r3SPiv_tabPivot' : tabId === 'condfmt' ? 'r3SPiv_tabCondFmt' : 'r3SPiv_tabDiag';
      const el = byId(btnId);
      if (el) {
        el.className = 'r3SPiv_tab' + (state.activeTab === tabId ? ' r3SPiv_active' : '');
        el.setAttribute('aria-selected', state.activeTab === tabId ? 'true' : 'false');
      }
    });
  }

  function renderEmptyState(body) {
    body.innerHTML = [
      '<div class="r3SPiv_card">',
      '  <div class="r3SPiv_empty">',
      '    No tabular data loaded yet. Open a sheet with headers, switch to <strong>Paste CSV/TSV</strong>, or click <strong>Load Sample</strong> above.',
      '  </div>',
      '</div>'
    ].join('\n');
  }

  /* ------------------------------------------------------------------ */
  /* Tab 1: Pivot Table Studio                                          */
  /* ------------------------------------------------------------------ */

  function renderPivotTab(body) {
    if (!state.headers.length) {
      renderEmptyState(body);
      return;
    }
    ensureDefaultPivotFields();
    const cfg = state.pivotCfg;
    const pivot = buildPivot(state.rows, cfg);
    state.lastPivot = pivot;

    const fieldOpts = state.headers.map(function (h) {
      return '<option value="' + escHtml(h) + '">' + escHtml(h) + '</option>';
    }).join('');
    const colOpts = '<option value="">(None — 1D Summary)</option>' + fieldOpts;
    const aggOpts = AGG_TYPES.map(function (a) {
      return '<option value="' + a.id + '"' + (cfg.agg === a.id ? ' selected' : '') + '>' + a.label + '</option>';
    }).join('');

    let tableHtml = '';
    if (!pivot.rowKeys.length) {
      tableHtml = '<div class="r3SPiv_empty">No rows to aggregate.</div>';
    } else {
      const thCols = pivot.colField
        ? pivot.colKeys.map(function (ck) { return '<th class="r3SPiv_num">' + escHtml(ck) + '</th>'; }).join('') + '<th class="r3SPiv_num">Grand Total</th>'
        : '<th class="r3SPiv_num">' + escHtml(pivot.agg + ' of ' + pivot.valueField) + '</th>';

      const bodyRows = pivot.rowKeys.map(function (rk) {
        const tds = pivot.colField
          ? pivot.colKeys.map(function (ck) {
              return '<td class="r3SPiv_num">' + escHtml(fmtNum(pivot.matrix[rk][ck])) + '</td>';
            }).join('') + '<td class="r3SPiv_num r3SPiv_row_total">' + escHtml(fmtNum(pivot.rowTotals[rk])) + '</td>'
          : '<td class="r3SPiv_num">' + escHtml(fmtNum(pivot.rowTotals[rk])) + '</td>';
        return '<tr><td class="r3SPiv_row_key">' + escHtml(rk) + '</td>' + tds + '</tr>';
      }).join('');

      const footTds = pivot.colField
        ? pivot.colKeys.map(function (ck) {
            return '<td class="r3SPiv_num">' + escHtml(fmtNum(pivot.colTotals[ck])) + '</td>';
          }).join('') + '<td class="r3SPiv_num">' + escHtml(fmtNum(pivot.grandTotal)) + '</td>'
        : '<td class="r3SPiv_num">' + escHtml(fmtNum(pivot.grandTotal)) + '</td>';

      tableHtml = [
        '<div class="r3SPiv_table_wrap">',
        '  <table class="r3SPiv_table" id="r3SPiv_pivotTable">',
        '    <thead><tr><th>' + escHtml(pivot.rowField + (pivot.colField ? ' / ' + pivot.colField : '')) + '</th>' + thCols + '</tr></thead>',
        '    <tbody>' + bodyRows + '<tr class="r3SPiv_total_row"><td>Grand Total</td>' + footTds + '</tr></tbody>',
        '  </table>',
        '</div>'
      ].join('\n');
    }

    body.innerHTML = [
      '<div class="r3SPiv_card">',
      '  <div class="r3SPiv_card_title">',
      '    <span>Pivot Configuration</span>',
      '    <span class="r3SPiv_badge">' + pivot.rowKeys.length + ' rows &times; ' + (pivot.colField ? pivot.colKeys.length : 1) + ' cols</span>',
      '  </div>',
      '  <div class="r3SPiv_row">',
      '    <div class="r3SPiv_field"><label class="r3SPiv_label" for="r3SPiv_rowField">Row Field</label><select class="r3SPiv_select" id="r3SPiv_rowField">' + fieldOpts + '</select></div>',
      '    <div class="r3SPiv_field"><label class="r3SPiv_label" for="r3SPiv_colField">Column Field (optional)</label><select class="r3SPiv_select" id="r3SPiv_colField">' + colOpts + '</select></div>',
      '    <div class="r3SPiv_field"><label class="r3SPiv_label" for="r3SPiv_valField">Value Field</label><select class="r3SPiv_select" id="r3SPiv_valField">' + fieldOpts + '</select></div>',
      '    <div class="r3SPiv_field" style="max-width:150px;"><label class="r3SPiv_label" for="r3SPiv_aggSel">Aggregation</label><select class="r3SPiv_select" id="r3SPiv_aggSel">' + aggOpts + '</select></div>',
      '  </div>',
      '  <div class="r3SPiv_row" style="justify-content:flex-end;">',
      '    <button type="button" class="r3SPiv_btn" id="r3SPiv_copyPivotBtn">Copy Pivot Table</button>',
      '    <button type="button" class="r3SPiv_btn r3SPiv_btn_primary" id="r3SPiv_exportPivotBtn">Export Pivot CSV</button>',
      '  </div>',
      '</div>',
      '<div class="r3SPiv_card">',
      '  <div class="r3SPiv_card_title"><span>Live Pivot Matrix</span><span style="font-size:12px;font-weight:500;color:#64748b;">CSV export guards = + - @ against formula injection</span></div>',
      tableHtml,
      '</div>'
    ].join('\n');

    byId('r3SPiv_rowField').value = cfg.rowField;
    byId('r3SPiv_colField').value = cfg.colField;
    byId('r3SPiv_valField').value = cfg.valueField;
    byId('r3SPiv_aggSel').value = cfg.agg;

    byId('r3SPiv_rowField').addEventListener('change', function () {
      state.pivotCfg.rowField = this.value;
      renderPivotTab(body);
    });
    byId('r3SPiv_colField').addEventListener('change', function () {
      state.pivotCfg.colField = this.value;
      renderPivotTab(body);
    });
    byId('r3SPiv_valField').addEventListener('change', function () {
      state.pivotCfg.valueField = this.value;
      renderPivotTab(body);
    });
    byId('r3SPiv_aggSel').addEventListener('change', function () {
      state.pivotCfg.agg = this.value;
      renderPivotTab(body);
    });
    byId('r3SPiv_exportPivotBtn').addEventListener('click', function () {
      if (!state.lastPivot) return;
      const fname = 'pivot_' + String(state.lastPivot.rowField).replace(/[^a-zA-Z0-9_-]+/g, '_') + '_' + state.lastPivot.agg.toLowerCase() + '.csv';
      safeDownload('\uFEFF' + state.lastPivot.csv, fname, 'text/csv;charset=utf-8');
      showToast('Exported ' + fname, 'ok');
    });
    byId('r3SPiv_copyPivotBtn').addEventListener('click', function () {
      if (!state.lastPivot) return;
      copyText(state.lastPivot.tsv).then(function (ok) {
        showToast(ok ? 'Pivot table copied to clipboard.' : 'Clipboard copy unavailable.', ok ? 'ok' : 'err');
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Tab 2: Conditional Formatting Rules Manager                        */
  /* ------------------------------------------------------------------ */

  function renderCondFmtTab(body) {
    state.rules = getCondFmtRules();
    const hasData = state.headers.length > 0;
    const colOptions = hasData
      ? state.headers.map(function (h) { return '<option value="' + escHtml(h) + '">' + escHtml(h) + '</option>'; }).join('')
      : '<option value="">(Load data first)</option>';
    const typeOptions = RULE_TYPES.map(function (t) {
      return '<option value="' + t.id + '">' + escHtml(t.label) + '</option>';
    }).join('');

    const editing = state.editingRuleId
      ? state.rules.find(function (r) { return r.id === state.editingRuleId; }) || null
      : null;

    const ruleItemsHtml = state.rules.length
      ? state.rules.map(function (r) {
          const tObj = RULE_TYPES.find(function (t) { return t.id === r.type; });
          const label = tObj ? tObj.label : r.type;
          const needsVal = r.type === 'gt' || r.type === 'lt' || r.type === 'contains' || r.type === 'topN';
          return [
            '<div class="r3SPiv_rule_item" data-rule-id="' + escHtml(r.id) + '">',
            '  <input type="checkbox" class="r3SPiv_rule_toggle" data-id="' + escHtml(r.id) + '"' + (r.enabled ? ' checked' : '') + ' style="width:20px;height:20px;cursor:pointer;" aria-label="Toggle rule">',
            '  <span style="width:14px;height:14px;border-radius:4px;display:inline-block;background:' + escHtml(r.color) + ';border:1px solid #cbd5e1;"></span>',
            '  <strong style="font-size:13px;">' + escHtml(r.col) + '</strong>',
            '  <span class="r3SPiv_badge">' + escHtml(label) + (needsVal && r.value !== '' ? ': ' + escHtml(r.value) : '') + '</span>',
            '  <div style="margin-left:auto;display:flex;gap:6px;">',
            '    <button type="button" class="r3SPiv_btn r3SPiv_rule_edit" data-id="' + escHtml(r.id) + '">Edit</button>',
            '    <button type="button" class="r3SPiv_btn r3SPiv_btn_danger r3SPiv_rule_del" data-id="' + escHtml(r.id) + '">Delete</button>',
            '  </div>',
            '</div>'
          ].join('\n');
        }).join('\n')
      : '<div class="r3SPiv_empty" style="padding:12px;">No conditional formatting rules yet. Add a rule above to preview live highlights.</div>';

    let previewHtml = '';
    if (!hasData) {
      previewHtml = '<div class="r3SPiv_empty">Load sheet data or click <strong>Load Sample</strong> to preview highlighted cells live.</div>';
    } else {
      const ctx = buildCondFmtContext(state.rows, state.rules);
      const shownRows = state.rows.slice(0, PREVIEW_ROW_LIMIT);
      const thHtml = state.headers.map(function (h) { return '<th>' + escHtml(h) + '</th>'; }).join('');
      const trHtml = shownRows.map(function (row) {
        const tds = state.headers.map(function (h) {
          const val = row[h];
          const css = getCellStyleForRules(h, val, ctx);
          return '<td' + (css ? ' style="' + escHtml(css) + '"' : '') + '>' + escHtml(val) + '</td>';
        }).join('');
        return '<tr>' + tds + '</tr>';
      }).join('');
      previewHtml = [
        '<div class="r3SPiv_table_wrap">',
        '  <table class="r3SPiv_table"><thead><tr>' + thHtml + '</tr></thead><tbody>' + trHtml + '</tbody></table>',
        '</div>',
        state.rows.length > PREVIEW_ROW_LIMIT
          ? '<div style="font-size:12px;color:#64748b;">Previewing first ' + PREVIEW_ROW_LIMIT + ' of ' + state.rows.length + ' rows.</div>'
          : ''
      ].join('\n');
    }

    body.innerHTML = [
      '<div class="r3SPiv_card">',
      '  <div class="r3SPiv_card_title"><span>' + (editing ? 'Edit Rule' : 'Add Conditional Formatting Rule') + '</span><span style="font-size:12px;font-weight:500;color:#64748b;">Persisted to activeWb().r3CondFmt + SDSStore + localStorage</span></div>',
      '  <div class="r3SPiv_row">',
      '    <div class="r3SPiv_field"><label class="r3SPiv_label" for="r3SPiv_cfCol">Column</label><select class="r3SPiv_select" id="r3SPiv_cfCol">' + colOptions + '</select></div>',
      '    <div class="r3SPiv_field"><label class="r3SPiv_label" for="r3SPiv_cfType">Rule Type</label><select class="r3SPiv_select" id="r3SPiv_cfType">' + typeOptions + '</select></div>',
      '    <div class="r3SPiv_field" id="r3SPiv_cfValWrap"><label class="r3SPiv_label" for="r3SPiv_cfVal">Threshold / Text / N</label><input type="text" class="r3SPiv_input" id="r3SPiv_cfVal" placeholder="e.g. 15000 or North or 3"></div>',
      '    <div class="r3SPiv_field" style="flex:0 0 auto;min-width:60px;"><label class="r3SPiv_label" for="r3SPiv_cfColor">Accent</label><input type="color" class="r3SPiv_color" id="r3SPiv_cfColor" value="#2563eb"></div>',
      '    <button type="button" class="r3SPiv_btn r3SPiv_btn_primary" id="r3SPiv_cfSaveBtn">' + (editing ? 'Update Rule' : 'Add Rule') + '</button>',
      editing ? '<button type="button" class="r3SPiv_btn" id="r3SPiv_cfCancelBtn">Cancel</button>' : '',
      '  </div>',
      '</div>',
      '<div class="r3SPiv_card">',
      '  <div class="r3SPiv_card_title"><span>Active Rules (' + state.rules.length + ')</span>' +
        (state.rules.length ? '<button type="button" class="r3SPiv_btn r3SPiv_btn_danger" id="r3SPiv_cfClearBtn">Clear All Rules</button>' : '') +
      '</div>',
      '  <div class="r3SPiv_rule_list">' + ruleItemsHtml + '</div>',
      '</div>',
      '<div class="r3SPiv_card">',
      '  <div class="r3SPiv_card_title"><span>Live Highlight Preview</span></div>',
      previewHtml,
      '</div>'
    ].join('\n');

    const colSel = byId('r3SPiv_cfCol');
    const typeSel = byId('r3SPiv_cfType');
    const valInp = byId('r3SPiv_cfVal');
    const valWrap = byId('r3SPiv_cfValWrap');
    const colorInp = byId('r3SPiv_cfColor');

    if (editing) {
      if (state.headers.indexOf(editing.col) !== -1) colSel.value = editing.col;
      typeSel.value = editing.type;
      valInp.value = editing.value;
      colorInp.value = editing.color;
    } else if (state.headers.length) {
      const numericCol = state.headers.find(function (h) {
        return state.rows.some(function (r) { return Number.isFinite(parseNumeric(r[h])); });
      });
      if (numericCol) colSel.value = numericCol;
    }

    function syncValVisibility() {
      const t = typeSel.value;
      const show = (t === 'gt' || t === 'lt' || t === 'contains' || t === 'topN');
      valWrap.style.display = show ? 'flex' : 'none';
      if (t === 'topN') valInp.placeholder = 'e.g. 3 (Top N)';
      else if (t === 'contains') valInp.placeholder = 'e.g. North';
      else valInp.placeholder = 'e.g. 15000';
    }
    syncValVisibility();
    typeSel.addEventListener('change', syncValVisibility);

    byId('r3SPiv_cfSaveBtn').addEventListener('click', function () {
      if (!colSel.value) {
        showToast('Load data and pick a column first.', 'err');
        return;
      }
      const next = state.rules.slice();
      const ruleObj = {
        id: editing ? editing.id : makeId('cf'),
        type: typeSel.value,
        col: colSel.value,
        value: valInp.value.trim(),
        color: colorInp.value || '#2563eb',
        enabled: true
      };
      if (editing) {
        const idx = next.findIndex(function (r) { return r.id === editing.id; });
        if (idx >= 0) next[idx] = ruleObj;
        state.editingRuleId = null;
      } else {
        next.push(ruleObj);
      }
      saveCondFmtRules(next);
      showToast(editing ? 'Rule updated.' : 'Rule saved.', 'ok');
      renderCondFmtTab(body);
    });

    const cancelBtn = byId('r3SPiv_cfCancelBtn');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', function () {
        state.editingRuleId = null;
        renderCondFmtTab(body);
      });
    }

    const clearBtn = byId('r3SPiv_cfClearBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        state.editingRuleId = null;
        saveCondFmtRules([]);
        showToast('All conditional formatting rules cleared.', 'ok');
        renderCondFmtTab(body);
      });
    }

    body.querySelectorAll('.r3SPiv_rule_toggle').forEach(function (chk) {
      chk.addEventListener('change', function () {
        const id = this.getAttribute('data-id');
        const next = state.rules.map(function (r) {
          return r.id === id ? Object.assign({}, r, { enabled: chk.checked }) : r;
        });
        saveCondFmtRules(next);
        renderCondFmtTab(body);
      });
    });

    body.querySelectorAll('.r3SPiv_rule_edit').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.editingRuleId = this.getAttribute('data-id');
        renderCondFmtTab(body);
      });
    });

    body.querySelectorAll('.r3SPiv_rule_del').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        const next = state.rules.filter(function (r) { return r.id !== id; });
        if (state.editingRuleId === id) state.editingRuleId = null;
        saveCondFmtRules(next);
        showToast('Rule deleted.', 'ok');
        renderCondFmtTab(body);
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Tab 3: Auto-Filter & Statistical Outlier Diagnostics               */
  /* ------------------------------------------------------------------ */

  function renderDiagnosticsTab(body) {
    if (!state.headers.length) {
      renderEmptyState(body);
      return;
    }

    const filteredRows = applyFilters(state.rows, state.filters, state.globalSearch);
    const stats = computeColumnStats(filteredRows);

    const colOpts = state.headers.map(function (h) {
      return '<option value="' + escHtml(h) + '">' + escHtml(h) + '</option>';
    }).join('');

    const filterRowsHtml = state.filters.map(function (f) {
      const opOpts = FILTER_OPS.map(function (o) {
        return '<option value="' + o.id + '"' + (f.op === o.id ? ' selected' : '') + '>' + o.label + '</option>';
      }).join('');
      const hideVal = f.op === 'empty' || f.op === 'nonempty';
      return [
        '<div class="r3SPiv_row" data-fid="' + escHtml(f.id) + '" style="align-items:center;">',
        '  <div class="r3SPiv_field"><select class="r3SPiv_select r3SPiv_f_col" data-id="' + escHtml(f.id) + '">' + colOpts + '</select></div>',
        '  <div class="r3SPiv_field" style="max-width:170px;"><select class="r3SPiv_select r3SPiv_f_op" data-id="' + escHtml(f.id) + '">' + opOpts + '</select></div>',
        '  <div class="r3SPiv_field"' + (hideVal ? ' style="display:none;"' : '') + '><input type="text" class="r3SPiv_input r3SPiv_f_val" data-id="' + escHtml(f.id) + '" value="' + escHtml(f.value) + '" placeholder="Filter value..."></div>',
        '  <button type="button" class="r3SPiv_btn r3SPiv_btn_danger r3SPiv_f_del" data-id="' + escHtml(f.id) + '">Remove</button>',
        '</div>'
      ].join('\n');
    }).join('\n');

    const statsBodyHtml = stats.map(function (st) {
      const outlierBadge = st.outlierCount > 0
        ? '<span class="r3SPiv_badge r3SPiv_badge_warn">' + st.outlierCount + '</span>'
        : '<span class="r3SPiv_badge r3SPiv_badge_ok">0</span>';
      return [
        '<tr>',
        '  <td class="r3SPiv_row_key">' + escHtml(st.column) + '</td>',
        '  <td class="r3SPiv_num">' + st.count + '</td>',
        '  <td class="r3SPiv_num">' + (st.sum === null ? '—' : escHtml(fmtNum(st.sum))) + '</td>',
        '  <td class="r3SPiv_num">' + (st.mean === null ? '—' : escHtml(fmtNum(st.mean))) + '</td>',
        '  <td class="r3SPiv_num">' + (st.median === null ? '—' : escHtml(fmtNum(st.median))) + '</td>',
        '  <td class="r3SPiv_num">' + (st.stdDev === null ? '—' : escHtml(fmtNum(st.stdDev))) + '</td>',
        '  <td class="r3SPiv_num">' + (st.min === null ? '—' : escHtml(fmtNum(st.min))) + '</td>',
        '  <td class="r3SPiv_num">' + (st.max === null ? '—' : escHtml(fmtNum(st.max))) + '</td>',
        '  <td class="r3SPiv_num">' + (st.q1 === null ? '—' : escHtml(fmtNum(st.q1))) + '</td>',
        '  <td class="r3SPiv_num">' + (st.q3 === null ? '—' : escHtml(fmtNum(st.q3))) + '</td>',
        '  <td class="r3SPiv_num">' + outlierBadge + '</td>',
        '</tr>'
      ].join('\n');
    }).join('\n');

    const previewRows = filteredRows.slice(0, PREVIEW_ROW_LIMIT);
    const previewHtml = previewRows.length
      ? '<div class="r3SPiv_table_wrap"><table class="r3SPiv_table"><thead><tr>' +
          state.headers.map(function (h) { return '<th>' + escHtml(h) + '</th>'; }).join('') +
        '</tr></thead><tbody>' +
          previewRows.map(function (r) {
            return '<tr>' + state.headers.map(function (h) { return '<td>' + escHtml(r[h]) + '</td>'; }).join('') + '</tr>';
          }).join('') +
        '</tbody></table></div>'
      : '<div class="r3SPiv_empty">No rows match the active filters.</div>';

    body.innerHTML = [
      '<div class="r3SPiv_card">',
      '  <div class="r3SPiv_card_title">',
      '    <span>Multi-Column Auto-Filter</span>',
      '    <span class="r3SPiv_badge">Showing ' + filteredRows.length + ' of ' + state.rows.length + ' rows</span>',
      '  </div>',
      '  <div class="r3SPiv_row">',
      '    <div class="r3SPiv_field"><label class="r3SPiv_label" for="r3SPiv_globalSearch">Quick Search (all columns)</label><input type="text" class="r3SPiv_input" id="r3SPiv_globalSearch" value="' + escHtml(state.globalSearch) + '" placeholder="Type to filter rows..."></div>',
      '    <button type="button" class="r3SPiv_btn r3SPiv_btn_primary" id="r3SPiv_addFilterBtn">+ Add Column Filter</button>',
      '    <button type="button" class="r3SPiv_btn" id="r3SPiv_clearFilterBtn">Clear Filters</button>',
      '    <button type="button" class="r3SPiv_btn" id="r3SPiv_exportFilteredBtn">Export Filtered CSV</button>',
      '  </div>',
      filterRowsHtml,
      '</div>',
      '<div class="r3SPiv_card">',
      '  <div class="r3SPiv_card_title"><span>Per-Column Statistics &amp; IQR Outliers (1.5 &times; IQR rule)</span></div>',
      '  <div class="r3SPiv_table_wrap">',
      '    <table class="r3SPiv_table">',
      '      <thead><tr><th>Column</th><th class="r3SPiv_num">Count</th><th class="r3SPiv_num">Sum</th><th class="r3SPiv_num">Mean</th><th class="r3SPiv_num">Median</th><th class="r3SPiv_num">StdDev</th><th class="r3SPiv_num">Min</th><th class="r3SPiv_num">Max</th><th class="r3SPiv_num">Q1</th><th class="r3SPiv_num">Q3</th><th class="r3SPiv_num">Outliers</th></tr></thead>',
      '      <tbody>' + statsBodyHtml + '</tbody>',
      '    </table>',
      '  </div>',
      '</div>',
      '<div class="r3SPiv_card">',
      '  <div class="r3SPiv_card_title"><span>Filtered Data Preview</span></div>',
      previewHtml,
      '</div>'
    ].join('\n');

    state.filters.forEach(function (f) {
      const sel = body.querySelector('.r3SPiv_f_col[data-id="' + f.id + '"]');
      if (sel && state.headers.indexOf(f.col) !== -1) sel.value = f.col;
    });

    const gs = byId('r3SPiv_globalSearch');
    gs.addEventListener('input', function () {
      state.globalSearch = this.value;
    });
    gs.addEventListener('change', function () {
      state.globalSearch = this.value;
      renderDiagnosticsTab(body);
    });
    gs.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        state.globalSearch = this.value;
        renderDiagnosticsTab(body);
      }
    });

    byId('r3SPiv_addFilterBtn').addEventListener('click', function () {
      state.filters.push({ id: makeId('flt'), col: state.headers[0] || '', op: 'contains', value: '' });
      renderDiagnosticsTab(body);
    });

    byId('r3SPiv_clearFilterBtn').addEventListener('click', function () {
      state.filters = [];
      state.globalSearch = '';
      renderDiagnosticsTab(body);
    });

    byId('r3SPiv_exportFilteredBtn').addEventListener('click', function () {
      const curFiltered = applyFilters(state.rows, state.filters, state.globalSearch);
      const lines = [state.headers.map(csvSafeCell).join(',')];
      curFiltered.forEach(function (r) {
        lines.push(state.headers.map(function (h) { return csvSafeCell(r[h]); }).join(','));
      });
      safeDownload('\uFEFF' + lines.join('\r\n'), 'filtered_sheet_data.csv', 'text/csv;charset=utf-8');
      showToast('Exported ' + curFiltered.length + ' filtered rows.', 'ok');
    });

    body.querySelectorAll('.r3SPiv_f_col').forEach(function (sel) {
      sel.addEventListener('change', function () {
        const id = this.getAttribute('data-id');
        const target = state.filters.find(function (f) { return f.id === id; });
        if (target) target.col = this.value;
        renderDiagnosticsTab(body);
      });
    });

    body.querySelectorAll('.r3SPiv_f_op').forEach(function (sel) {
      sel.addEventListener('change', function () {
        const id = this.getAttribute('data-id');
        const target = state.filters.find(function (f) { return f.id === id; });
        if (target) target.op = this.value;
        renderDiagnosticsTab(body);
      });
    });

    body.querySelectorAll('.r3SPiv_f_val').forEach(function (inp) {
      inp.addEventListener('change', function () {
        const id = this.getAttribute('data-id');
        const target = state.filters.find(function (f) { return f.id === id; });
        if (target) target.value = this.value;
        renderDiagnosticsTab(body);
      });
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          const id = this.getAttribute('data-id');
          const target = state.filters.find(function (f) { return f.id === id; });
          if (target) target.value = this.value;
          renderDiagnosticsTab(body);
        }
      });
    });

    body.querySelectorAll('.r3SPiv_f_del').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        state.filters = state.filters.filter(function (f) { return f.id !== id; });
        renderDiagnosticsTab(body);
      });
    });
  }

  function renderTabBody() {
    const body = byId('r3SPiv_body');
    if (!body) return;
    if (state.activeTab === 'condfmt') renderCondFmtTab(body);
    else if (state.activeTab === 'diagnostics') renderDiagnosticsTab(body);
    else renderPivotTab(body);
  }

  /* ------------------------------------------------------------------ */
  /* Public API                                                         */
  /* ------------------------------------------------------------------ */

  function open(tab) {
    ensureModal();
    hydrateCondFmtFromStoreAsync();
    if (tab === 'pivot' || tab === 'condfmt' || tab === 'diagnostics') {
      state.activeTab = tab;
    }
    state.isOpen = true;
    loadInitialData();
    overlayEl.classList.add('r3SPiv_open');
    renderChrome();
    renderTabBody();
    return true;
  }

  function close() {
    state.isOpen = false;
    if (overlayEl) overlayEl.classList.remove('r3SPiv_open');
    return true;
  }

  const api = {
    __version: 'r3.2',
    open: open,
    close: close,
    buildPivot: buildPivot,
    getCondFmtRules: getCondFmtRules,
    saveCondFmtRules: saveCondFmtRules,
    computeColumnStats: computeColumnStats
  };

  window.__sdsR3SheetPivot = api;

  /* ------------------------------------------------------------------ */
  /* Command Palette Registration                                       */
  /* ------------------------------------------------------------------ */

  function registerCommand() {
    try {
      if (window.SDSCmd && typeof window.SDSCmd.register === 'function') {
        window.SDSCmd.register({
          id: 'r3-open-sheet-pivot',
          label: 'Sheet: Pivot Table, Conditional Formatting & Diagnostics',
          category: 'Sheets',
          module: 'sheet',
          keywords: 'pivot table conditional formatting outlier iqr stats filter csv',
          run: function () { open('pivot'); }
        });
        return true;
      }
    } catch (_) {}
    return false;
  }

  registerCommand();
})();
;


/* === Wave 4 Pack: r4_02_sheet_power_query_regex_forecast.js === */
/*!
 * SDS PDF Studio v9.2-r3 — Wave 4 Pack #2
 * r4_02_sheet_power_query_regex_forecast.js
 * 100% offline self-contained IIFE:
 *   1. Offline Power Query Transform Pipeline (Trim, Dedupe, Fill Down, Split, Regex w/ ReDoS guard, Unpivot)
 *   2. Time-Series Forecasting & Regression Lab (Linear Trend, Exponential Smoothing, Moving Average + SVG Chart)
 *   3. Visual XLOOKUP / VLOOKUP Formula Builder with Live Active-Sheet Preview
 *
 * Exports: window.__sdsR4SheetQuery = { open, close, runPipeline, computeForecast, buildLookupFormula }
 * Command: window.SDSCmd.register({ id: 'r4-open-sheet-query', ... })
 */
(function () {
  'use strict';

  var NS = 'r4SQry_';
  var MODAL_ID = NS + 'modal';
  var STYLE_ID = NS + 'style';
  var MAX_REGEX_LEN = 200;
  var MAX_CELL_TEXT_LEN = 50000;
  var MAX_PREVIEW_ROWS = 120;
  var MAX_GRID_ROWS = 5000;
  var MAX_GRID_COLS = 100;
  var BLOB_REVOKE_MS = 60000; // >= 45s

  var state = {
    tab: 'query',
    sourceMode: 'sheet', // 'sheet' | 'paste'
    rawPaste: '',
    headers: [],
    rows: [],
    meta: { rowOffset: 0, colOffset: 0, baseZero: true, sheetName: '' },
    steps: [],
    lastResult: null,
    forecast: {
      xCol: -1, // -1 = auto index 1..n
      yCol: 0,
      method: 'linear',
      alpha: 0.4,
      windowSize: 3,
      horizon: 6,
      lastOut: null
    },
    lookup: {
      mode: 'xlookup',
      lookupValue: '',
      lookupCol: 0,
      returnCol: 1,
      matchMode: 'exact', // 'exact' | 'approx'
      ifNotFound: '"Not Found"',
      targetCell: ''
    },
    statusMsg: '',
    statusType: 'info'
  };

  /* -------------------- Utilities -------------------- */

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function colToLetter(colIndexZeroBased) {
    var n = Math.max(0, Math.floor(colIndexZeroBased));
    var s = '';
    n += 1;
    while (n > 0) {
      var rem = (n - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function makeMap() {
    return Object.create(null);
  }

  function isFiniteNum(v) {
    if (v === '' || v == null || typeof v === 'boolean') return false;
    var n = Number(String(v).replace(/,/g, '').trim());
    return Number.isFinite(n);
  }

  function toNum(v) {
    return Number(String(v).replace(/,/g, '').trim());
  }

  function fmtNum(v, digits) {
    if (!Number.isFinite(v)) return '—';
    var d = digits == null ? 4 : digits;
    return Number(v.toFixed(d)).toString();
  }

  function formulaSafeCell(val) {
    var s = String(val == null ? '' : val);
    if (!s.length) return s;
    if (/^[ \t]*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?[ \t]*$/.test(s)) {
      return s;
    }
    if (/^[ \t\r\n]*[=+\-@]/.test(s) || /^[\t\r]/.test(s)) {
      return "'" + s;
    }
    return s;
  }

  function toCsvRfc4180(headers, rows) {
    var escapeField = function (v) {
      var safe = formulaSafeCell(v);
      if (/[",\r\n]/.test(safe)) {
        return '"' + safe.replace(/"/g, '""') + '"';
      }
      return safe;
    };
    var lines = [];
    if (headers && headers.length) {
      lines.push(headers.map(escapeField).join(','));
    }
    for (var i = 0; i < rows.length; i++) {
      lines.push(rows[i].map(escapeField).join(','));
    }
    return lines.join('\r\n');
  }

  function downloadCsv(filename, headers, rows) {
    var csv = toCsvRfc4180(headers, rows);
    var blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || 'power_query_export.csv';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a);
      URL.revokeObjectURL(url);
    }, BLOB_REVOKE_MS);
  }

  function parseDelimitedText(text) {
    var raw = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    if (!raw.trim()) return { headers: [], rows: [] };
    var firstLine = raw.split('\n')[0] || '';
    var delim = (firstLine.split('\t').length > firstLine.split(',').length) ? '\t' : ',';
    var parsed = [];
    var row = [];
    var field = '';
    var inQuotes = false;

    for (var i = 0; i < raw.length; i++) {
      var ch = raw[i];
      var next = raw[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          field += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === delim) {
          row.push(field);
          field = '';
        } else if (ch === '\n') {
          row.push(field);
          parsed.push(row);
          row = [];
          field = '';
        } else {
          field += ch;
        }
      }
    }
    if (field.length > 0 || row.length > 0) {
      row.push(field);
      parsed.push(row);
    }

    parsed = parsed.filter(function (r) {
      return r.some(function (c) { return String(c).trim() !== ''; });
    });
    if (!parsed.length) return { headers: [], rows: [] };

    var width = 0;
    for (var r = 0; r < parsed.length; r++) {
      if (parsed[r].length > width) width = parsed[r].length;
    }
    for (var r2 = 0; r2 < parsed.length; r2++) {
      while (parsed[r2].length < width) parsed[r2].push('');
    }
    return {
      headers: parsed[0].map(function (h, idx) {
        var t = String(h).trim();
        return t || ('Col ' + colToLetter(idx));
      }),
      rows: parsed.slice(1)
    };
  }

  /* -------------------- ReDoS Guard -------------------- */

  function validateSafeRegex(pattern, flags) {
    var p = String(pattern == null ? '' : pattern);
    if (!p.length) {
      return { ok: false, error: 'Regex pattern cannot be empty.' };
    }
    if (p.length > MAX_REGEX_LEN) {
      return { ok: false, error: 'Regex pattern exceeds max length (' + MAX_REGEX_LEN + ').' };
    }
    // Reject obvious nested quantifiers such as (a+)+, (.*)*, (a{1,5})+, ([a-z]+)*, (a|a)+
    var nestedQuant = /\((?:[^()\\]|\\.)*[+*](?:[^()\\]|\\.)*\)\s*(?:[+*]|\{\d+,?\d*\})/;
    var dupQuant = /([+*])\s*\1|\{\d+,?\d*\}\s*[+*]/;
    if (nestedQuant.test(p) || dupQuant.test(p)) {
      return { ok: false, error: 'Unsafe regex blocked (nested/repeated quantifier ReDoS risk).' };
    }
    // Reject quantified alternation groups e.g. (a|aa)+$ and nested quantified parens ((a+)){2,}
    var groupAltQuant = /\((?:[^()\\]|\\.)*\|(?:[^()\\]|\\.)*\)\s*(?:[+*]|\{\d+,?\d*\})/;
    if (groupAltQuant.test(p)) {
      return { ok: false, error: 'Unsafe regex blocked (ambiguous alternation quantifier risk).' };
    }
    var stackHasQuant = [];
    var inClass = false;
    for (var qi = 0; qi < p.length; qi++) {
      var qc = p[qi];
      if (qc === '\\') { qi++; continue; }
      if (qc === '[' && !inClass) { inClass = true; continue; }
      if (qc === ']' && inClass) { inClass = false; continue; }
      if (inClass) continue;
      if (qc === '(') {
        stackHasQuant.push(false);
      } else if (qc === ')') {
        var innerHadQuant = stackHasQuant.length ? stackHasQuant.pop() : false;
        var rest = p.slice(qi + 1);
        var hasOuterQuant = /^\s*(?:[+*]|\{\d+,?\d*\})/.test(rest);
        if (innerHadQuant && hasOuterQuant) {
          return { ok: false, error: 'Unsafe regex blocked (nested group quantifier ReDoS risk).' };
        }
        if (stackHasQuant.length && (innerHadQuant || hasOuterQuant)) {
          stackHasQuant[stackHasQuant.length - 1] = true;
        }
      } else if (qc === '+' || qc === '*' || (qc === '{' && /^\{\d+,?\d*\}/.test(p.slice(qi)))) {
        if (stackHasQuant.length) stackHasQuant[stackHasQuant.length - 1] = true;
      }
    }
    var safeFlags = String(flags == null ? 'g' : flags).replace(/[^gimsuy]/g, '');
    // Deduplicate flags
    var flagSeen = makeMap();
    var dedupFlags = '';
    for (var i = 0; i < safeFlags.length; i++) {
      var f = safeFlags[i];
      if (!flagSeen[f]) {
        flagSeen[f] = true;
        dedupFlags += f;
      }
    }
    try {
      var rx = new RegExp(p, dedupFlags);
      return { ok: true, regex: rx };
    } catch (err) {
      return { ok: false, error: 'Invalid regex: ' + (err && err.message ? err.message : String(err)) };
    }
  }

  /* -------------------- Active Sheet Adapter (window.__sdsV6S5) -------------------- */

  function getSheetApi() {
    var api = window.__sdsV6S5;
    if (api && typeof api === 'object') return api;
    return null;
  }

  function detectBaseZero(api) {
    if (!api || typeof api.parseCellRef !== 'function') return true;
    try {
      var ref = api.parseCellRef('A1');
      if (ref && typeof ref.row === 'number') {
        return ref.row === 0;
      }
    } catch (_) { /* ignore */ }
    return true;
  }

  function extractCellDisplay(rawEntry, computedVal) {
    if (computedVal !== undefined && computedVal !== null) {
      if (typeof computedVal === 'object') {
        if ('value' in computedVal && computedVal.value != null) return String(computedVal.value);
        if ('v' in computedVal && computedVal.v != null) return String(computedVal.v);
        if ('text' in computedVal && computedVal.text != null) return String(computedVal.text);
      }
      return String(computedVal);
    }
    if (rawEntry === undefined || rawEntry === null) return '';
    if (typeof rawEntry === 'object') {
      if ('v' in rawEntry && rawEntry.v != null) return String(rawEntry.v);
      if ('value' in rawEntry && rawEntry.value != null) return String(rawEntry.value);
      if ('raw' in rawEntry && rawEntry.raw != null) return String(rawEntry.raw);
      if ('formula' in rawEntry && rawEntry.formula != null) return String(rawEntry.formula);
      return '';
    }
    return String(rawEntry);
  }

  function readActiveSheetData() {
    var api = getSheetApi();
    if (!api || typeof api.activeSheet !== 'function') {
      return { ok: false, reason: 'window.__sdsV6S5 not available; paste CSV/TSV instead.' };
    }
    var sheet;
    try {
      sheet = api.activeSheet();
    } catch (e) {
      return { ok: false, reason: 'Unable to read activeSheet().' };
    }
    if (!sheet) {
      return { ok: false, reason: 'No active sheet found.' };
    }

    var baseZero = detectBaseZero(api);
    var parseRef = typeof api.parseCellRef === 'function' ? api.parseCellRef : null;
    var computedMap = null;
    try {
      var st = typeof api.getState === 'function' ? api.getState() : null;
      if (st && st.computed) {
        if (sheet.id && st.computed[sheet.id] && typeof st.computed[sheet.id] === 'object') {
          computedMap = st.computed[sheet.id];
        } else if (sheet.name && st.computed[sheet.name] && typeof st.computed[sheet.name] === 'object') {
          computedMap = st.computed[sheet.name];
        } else {
          computedMap = st.computed;
        }
      }
    } catch (_) { /* ignore */ }

    var cellsObj = sheet.cells && typeof sheet.cells === 'object' ? sheet.cells : makeMap();
    var allKeys = makeMap();
    var k;
    for (k in cellsObj) {
      if (Object.prototype.hasOwnProperty.call(cellsObj, k)) allKeys[k] = true;
    }
    if (computedMap) {
      for (k in computedMap) {
        if (Object.prototype.hasOwnProperty.call(computedMap, k)) allKeys[k] = true;
      }
    }

    var coords = [];
    var minRow = Infinity, maxRow = -Infinity, minCol = Infinity, maxCol = -Infinity;
    for (k in allKeys) {
      if (!Object.prototype.hasOwnProperty.call(allKeys, k)) continue;
      var parsed = null;
      var rcMatch = /^(\d+),(\d+)$/.exec(k);
      if (rcMatch) {
        parsed = { row: parseInt(rcMatch[1], 10), col: parseInt(rcMatch[2], 10) };
      } else if (parseRef) {
        try {
          parsed = parseRef(k);
        } catch (_) { parsed = null; }
      }
      if (!parsed || typeof parsed.row !== 'number' || typeof parsed.col !== 'number') continue;
      if (parsed.row < 0 || parsed.col < 0) continue;
      var val = extractCellDisplay(cellsObj[k], computedMap ? computedMap[k] : undefined);
      if (val === '') continue;
      coords.push({ row: parsed.row, col: parsed.col, val: val });
      if (parsed.row < minRow) minRow = parsed.row;
      if (parsed.row > maxRow) maxRow = parsed.row;
      if (parsed.col < minCol) minCol = parsed.col;
      if (parsed.col > maxCol) maxCol = parsed.col;
    }

    if (!coords.length) {
      return {
        ok: true,
        headers: [],
        rows: [],
        meta: { rowOffset: baseZero ? 0 : 1, colOffset: baseZero ? 0 : 1, baseZero: baseZero, sheetName: sheet.name || 'Active Sheet' }
      };
    }

    var numRows = Math.min(maxRow - minRow + 1, MAX_GRID_ROWS);
    var numCols = Math.min(maxCol - minCol + 1, MAX_GRID_COLS);
    var grid = new Array(numRows);
    for (var r = 0; r < numRows; r++) {
      grid[r] = new Array(numCols).fill('');
    }
    for (var i = 0; i < coords.length; i++) {
      var c = coords[i];
      var rr = c.row - minRow;
      var cc = c.col - minCol;
      if (rr >= 0 && rr < numRows && cc >= 0 && cc < numCols) {
        grid[rr][cc] = c.val;
      }
    }

    var headers = grid[0].map(function (h, idx) {
      var t = String(h).trim();
      return t || ('Col ' + colToLetter(minCol - (baseZero ? 0 : 1) + idx));
    });
    return {
      ok: true,
      headers: headers,
      rows: grid.slice(1),
      meta: {
        rowOffset: minRow,
        colOffset: minCol,
        baseZero: baseZero,
        sheetName: sheet.name || 'Active Sheet'
      }
    };
  }

  function makeCellKey(api, row, col, baseZero) {
    if (api && typeof api.cellKey === 'function') {
      try {
        return api.cellKey(row, col);
      } catch (_) { /* fallback below */ }
    }
    var r1 = baseZero ? row + 1 : row;
    var c0 = baseZero ? col : col - 1;
    return colToLetter(c0) + String(r1);
  }

  function writeGridToActiveSheet(headers, rows, options) {
    var api = getSheetApi();
    if (!api || typeof api.activeSheet !== 'function') {
      return { ok: false, error: 'window.__sdsV6S5 is not available. Export CSV instead.' };
    }
    var sheet = api.activeSheet();
    if (!sheet) {
      return { ok: false, error: 'No active sheet to update.' };
    }
    if (!sheet.cells || typeof sheet.cells !== 'object') {
      sheet.cells = makeMap();
    }

    var opts = options || {};
    var append = !!opts.append;
    var baseZero = state.meta.baseZero;
    var rowOffset = state.meta.rowOffset;
    var colOffset = state.meta.colOffset;

    if (typeof api.pushUndoSnapshot === 'function') {
      try { api.pushUndoSnapshot(); } catch (_) { /* ignore */ }
    } else if (typeof api.pushUndo === 'function') {
      try { api.pushUndo('Power Query / Forecast Update'); } catch (_) { /* ignore */ }
    }

    var sampleEntry = null;
    for (var sk in sheet.cells) {
      if (Object.prototype.hasOwnProperty.call(sheet.cells, sk)) {
        sampleEntry = sheet.cells[sk];
        break;
      }
    }
    var wrapObject = sampleEntry && typeof sampleEntry === 'object' && ('raw' in sampleEntry || 'v' in sampleEntry);

    var writeCell = function (r, c, value) {
      var key = makeCellKey(api, r, c, baseZero);
      var sVal = value == null ? '' : String(value);
      if (sVal === '') {
        delete sheet.cells[key];
      } else if (wrapObject) {
        var obj = {};
        if ('raw' in sampleEntry) obj.raw = sVal;
        if ('v' in sampleEntry) obj.v = isFiniteNum(sVal) && !/^0\d/.test(sVal) ? toNum(sVal) : sVal;
        sheet.cells[key] = obj;
      } else {
        sheet.cells[key] = sVal;
      }
    };

    if (append) {
      var startRow = rowOffset + (state.headers.length ? 1 : 0) + state.rows.length;
      for (var ar = 0; ar < rows.length; ar++) {
        for (var ac = 0; ac < rows[ar].length; ac++) {
          writeCell(startRow + ar, colOffset + ac, rows[ar][ac]);
        }
      }
    } else {
      var full = [];
      if (headers && headers.length) full.push(headers);
      for (var i = 0; i < rows.length; i++) full.push(rows[i]);

      // Clear previous bounds
      var prevRows = Math.max(full.length, (state.headers.length ? 1 : 0) + state.rows.length);
      var prevCols = Math.max(
        headers ? headers.length : 0,
        state.headers ? state.headers.length : 0
      );
      for (var pr = 0; pr < prevRows; pr++) {
        for (var pc = 0; pc < prevCols; pc++) {
          writeCell(rowOffset + pr, colOffset + pc, '');
        }
      }
      for (var rr = 0; rr < full.length; rr++) {
        for (var cc = 0; cc < full[rr].length; cc++) {
          writeCell(rowOffset + rr, colOffset + cc, full[rr][cc]);
        }
      }
    }

    if (typeof api.recalcAndRender === 'function') {
      try { api.recalcAndRender(); } catch (_) { /* ignore */ }
    } else if (typeof api.renderAll === 'function') {
      try { api.renderAll(); } catch (_) { /* ignore */ }
    }
    if (typeof api.scheduleSave === 'function') {
      try { api.scheduleSave(); } catch (_) { /* ignore */ }
    }

    return { ok: true };
  }

  /* -------------------- 1. Power Query Transform Engine -------------------- */

  function cloneGrid(rows) {
    var out = new Array(rows.length);
    for (var i = 0; i < rows.length; i++) {
      out[i] = rows[i].slice();
    }
    return out;
  }

  function runPipeline(inputRows, steps) {
    var warnings = [];
    var raw = Array.isArray(inputRows) ? inputRows : [];
    var headers = raw.length ? raw[0].map(function (h, i) { return String(h == null ? ('Col ' + colToLetter(i)) : h); }) : [];
    var rows = raw.length > 1 ? cloneGrid(raw.slice(1)) : [];
    var inputRowCount = rows.length;
    var applied = 0;

    var list = Array.isArray(steps) ? steps : [];
    for (var s = 0; s < list.length; s++) {
      var step = list[s];
      if (!step || !step.type) continue;

      if (step.type === 'trim') {
        var targetCols = Array.isArray(step.cols) && step.cols.length ? step.cols : null;
        for (var r = 0; r < rows.length; r++) {
          for (var c = 0; c < rows[r].length; c++) {
            if (targetCols && targetCols.indexOf(c) === -1) continue;
            rows[r][c] = String(rows[r][c] == null ? '' : rows[r][c])
              .replace(/[\u00A0\u200B-\u200D\uFEFF]/g, ' ')
              .replace(/[^\S\r\n]+/g, ' ')
              .trim();
          }
        }
        applied++;
      } else if (step.type === 'dedupe') {
        var keyCols = Array.isArray(step.cols) && step.cols.length ? step.cols : null;
        var seen = makeMap();
        var uniq = [];
        for (var dr = 0; dr < rows.length; dr++) {
          var keyParts = [];
          if (keyCols) {
            for (var ki = 0; ki < keyCols.length; ki++) {
              keyParts.push(String(rows[dr][keyCols[ki]] == null ? '' : rows[dr][keyCols[ki]]));
            }
          } else {
            for (var kc = 0; kc < rows[dr].length; kc++) {
              keyParts.push(String(rows[dr][kc] == null ? '' : rows[dr][kc]));
            }
          }
          var sig = JSON.stringify(keyParts);
          if (!seen[sig]) {
            seen[sig] = true;
            uniq.push(rows[dr]);
          }
        }
        rows = uniq;
        applied++;
      } else if (step.type === 'fillDown') {
        var fCols = Array.isArray(step.cols) && step.cols.length ? step.cols : null;
        var lastVals = makeMap();
        for (var fr = 0; fr < rows.length; fr++) {
          for (var fc = 0; fc < headers.length; fc++) {
            if (fCols && fCols.indexOf(fc) === -1) continue;
            var cur = String(rows[fr][fc] == null ? '' : rows[fr][fc]).trim();
            if (cur === '' && lastVals[fc] !== undefined) {
              rows[fr][fc] = lastVals[fc];
            } else if (cur !== '') {
              lastVals[fc] = rows[fr][fc];
            }
          }
        }
        applied++;
      } else if (step.type === 'split') {
        var colIdx = Number(step.col);
        var delim = step.delimiter != null ? String(step.delimiter) : ',';
        var maxParts = step.maxParts ? Math.max(2, Math.min(20, Math.floor(Number(step.maxParts)))) : 0;
        if (!Number.isInteger(colIdx) || colIdx < 0 || colIdx >= headers.length || !delim.length) {
          warnings.push('Split skipped: invalid column or empty delimiter.');
          continue;
        }
        var partCount = 2;
        var splitRows = [];
        for (var sr = 0; sr < rows.length; sr++) {
          var cellText = String(rows[sr][colIdx] == null ? '' : rows[sr][colIdx]);
          var parts;
          if (maxParts > 0) {
            var rawParts = cellText.split(delim);
            if (rawParts.length > maxParts) {
              parts = rawParts.slice(0, maxParts - 1);
              parts.push(rawParts.slice(maxParts - 1).join(delim));
            } else {
              parts = rawParts;
            }
          } else {
            parts = cellText.split(delim);
          }
          if (parts.length > partCount) partCount = Math.min(20, parts.length);
          splitRows.push(parts);
        }
        var baseName = headers[colIdx];
        var newHeaders = headers.slice(0, colIdx);
        for (var p = 0; p < partCount; p++) {
          newHeaders.push(baseName + '_' + (p + 1));
        }
        newHeaders = newHeaders.concat(headers.slice(colIdx + 1));
        headers = newHeaders;

        rows = rows.map(function (row, idx) {
          var sp = splitRows[idx];
          var padded = new Array(partCount);
          for (var pi = 0; pi < partCount; pi++) {
            padded[pi] = sp[pi] != null ? sp[pi] : '';
          }
          return row.slice(0, colIdx).concat(padded).concat(row.slice(colIdx + 1));
        });
        applied++;
      } else if (step.type === 'regex') {
        var check = validateSafeRegex(step.pattern, step.flags == null ? 'g' : step.flags);
        if (!check.ok) {
          warnings.push('Regex step blocked: ' + check.error);
          continue;
        }
        var rx = check.regex;
        var rep = String(step.replacement == null ? '' : step.replacement);
        var rxCol = step.col === 'all' || step.col == null ? -1 : Number(step.col);
        for (var rr = 0; rr < rows.length; rr++) {
          for (var rc = 0; rc < rows[rr].length; rc++) {
            if (rxCol !== -1 && rc !== rxCol) continue;
            var txt = String(rows[rr][rc] == null ? '' : rows[rr][rc]);
            if (txt.length > MAX_CELL_TEXT_LEN) {
              warnings.push('Cell text truncated past ' + MAX_CELL_TEXT_LEN + ' chars for ReDoS safety.');
              txt = txt.slice(0, MAX_CELL_TEXT_LEN);
            }
            rx.lastIndex = 0;
            rows[rr][rc] = txt.replace(rx, rep);
          }
        }
        applied++;
      } else if (step.type === 'unpivot') {
        var idCols = Array.isArray(step.idCols) ? step.idCols.filter(function (i) { return i >= 0 && i < headers.length; }) : [];
        var idMap = makeMap();
        for (var ii = 0; ii < idCols.length; ii++) idMap[idCols[ii]] = true;
        var valCols = Array.isArray(step.valueCols)
          ? step.valueCols.filter(function (i) { return i >= 0 && i < headers.length && !idMap[i]; })
          : headers.map(function (_, idx) { return idx; }).filter(function (idx) { return !idMap[idx]; });
        if (!valCols.length) {
          warnings.push('Unpivot skipped: no value columns selected.');
          continue;
        }
        var attrName = String(step.attrName || 'Attribute');
        var valueName = String(step.valueName || 'Value');
        var outHeaders = idCols.map(function (i) { return headers[i]; }).concat([attrName, valueName]);
        var outRows = [];
        for (var ur = 0; ur < rows.length; ur++) {
          var idVals = idCols.map(function (i) { return rows[ur][i] == null ? '' : rows[ur][i]; });
          for (var vi = 0; vi < valCols.length; vi++) {
            var vc = valCols[vi];
            outRows.push(idVals.concat([headers[vc], rows[ur][vc] == null ? '' : rows[ur][vc]]));
          }
        }
        headers = outHeaders;
        rows = outRows;
        applied++;
      }
    }

    return {
      headers: headers,
      rows: rows,
      stats: {
        inputRows: inputRowCount,
        outputRows: rows.length,
        stepsApplied: applied,
        warnings: warnings
      }
    };
  }

  /* -------------------- 2. Time-Series Forecasting & Regression Lab -------------------- */

  function computeForecast(opts) {
    var o = opts || {};
    var yRaw = Array.isArray(o.yValues) ? o.yValues : [];
    var xRaw = Array.isArray(o.xValues) && o.xValues.length === yRaw.length ? o.xValues : null;
    var labelsRaw = Array.isArray(o.labels) ? o.labels : null;

    var xHist = [];
    var yHist = [];
    var labelsHist = [];
    var isValidNum = function (v) {
      if (v === '' || v == null || typeof v === 'boolean') return false;
      if (typeof v === 'string' && !v.trim()) return false;
      return Number.isFinite(Number(v));
    };
    for (var i = 0; i < yRaw.length; i++) {
      if (!isValidNum(yRaw[i])) continue;
      if (xRaw && !isValidNum(xRaw[i])) continue;
      var yv = Number(yRaw[i]);
      var xv = xRaw ? Number(xRaw[i]) : (i + 1);
      xHist.push(xv);
      yHist.push(yv);
      labelsHist.push(labelsRaw && labelsRaw[i] != null ? String(labelsRaw[i]) : String(xv));
    }

    var n = yHist.length;
    var method = o.method === 'ema' || o.method === 'sma' ? o.method : 'linear';
    var rawAlpha = (o.alpha === '' || o.alpha == null) ? 0.4 : Number(o.alpha);
    var alpha = Number.isFinite(rawAlpha) ? Math.max(0.1, Math.min(0.9, rawAlpha)) : 0.4;
    var k = Math.max(2, Math.min(12, Math.floor(Number(o.windowSize) || 3)));
    var horizon = Math.max(1, Math.min(24, Math.floor(Number(o.horizon) || 6)));

    if (n < 2) {
      return {
        ok: false,
        error: 'At least 2 numeric data points are required for forecasting.',
        method: method,
        n: n
      };
    }

    // Linear regression (always computed so trend metrics m, b, R^2 are available)
    var sumX = 0, sumY = 0, sumXX = 0, sumXY = 0;
    for (var j = 0; j < n; j++) {
      sumX += xHist[j];
      sumY += yHist[j];
      sumXX += xHist[j] * xHist[j];
      sumXY += xHist[j] * yHist[j];
    }
    var meanX = sumX / n;
    var meanY = sumY / n;
    var denom = (n * sumXX - sumX * sumX);
    var slope = Math.abs(denom) < 1e-12 ? 0 : (n * sumXY - sumX * sumY) / denom;
    var intercept = meanY - slope * meanX;

    var ssTot = 0, ssResLin = 0;
    var fittedLin = new Array(n);
    for (var j2 = 0; j2 < n; j2++) {
      var pred = slope * xHist[j2] + intercept;
      fittedLin[j2] = pred;
      var dy = yHist[j2] - meanY;
      var err = yHist[j2] - pred;
      ssTot += dy * dy;
      ssResLin += err * err;
    }
    var r2 = ssTot < 1e-12 ? 1 : Math.max(0, 1 - ssResLin / ssTot);

    // Step size for forecast X axis
    var stepX = 1;
    if (n >= 2) {
      var diffs = [];
      for (var di = 1; di < n; di++) {
        var d = xHist[di] - xHist[di - 1];
        if (Number.isFinite(d) && d > 0) diffs.push(d);
      }
      if (diffs.length) {
        stepX = diffs.reduce(function (a, b) { return a + b; }, 0) / diffs.length;
      }
    }

    var fitted = new Array(n);
    var forecast = new Array(horizon);
    var lower = new Array(horizon);
    var upper = new Array(horizon);
    var xForecast = new Array(horizon);
    var labelsForecast = new Array(horizon);

    var sqErrSum = 0;
    var errCount = 0;

    if (method === 'linear') {
      fitted = fittedLin;
      for (var li = 0; li < n; li++) {
        var le = yHist[li] - fitted[li];
        sqErrSum += le * le;
        errCount++;
      }
    } else if (method === 'ema') {
      var level = yHist[0];
      fitted[0] = level;
      for (var ei = 1; ei < n; ei++) {
        fitted[ei] = level;
        var ee = yHist[ei] - level;
        sqErrSum += ee * ee;
        errCount++;
        level = alpha * yHist[ei] + (1 - alpha) * level;
      }
      for (var eh = 0; eh < horizon; eh++) {
        forecast[eh] = level;
      }
    } else {
      // Moving average (windowSize k)
      var win = Math.min(k, n);
      for (var mi = 0; mi < n; mi++) {
        if (mi < win) {
          fitted[mi] = null;
        } else {
          var s = 0;
          for (var w = mi - win; w < mi; w++) s += yHist[w];
          fitted[mi] = s / win;
          var me = yHist[mi] - fitted[mi];
          sqErrSum += me * me;
          errCount++;
        }
      }
      var rolling = yHist.slice(n - win);
      for (var mh = 0; mh < horizon; mh++) {
        var avg = rolling.reduce(function (a, b) { return a + b; }, 0) / win;
        forecast[mh] = avg;
        rolling.shift();
        rolling.push(avg);
      }
    }

    var rmse = errCount > 0 ? Math.sqrt(sqErrSum / errCount) : 0;
    var lastX = xHist[n - 1];
    for (var h = 0; h < horizon; h++) {
      var xf = lastX + stepX * (h + 1);
      xForecast[h] = xf;
      labelsForecast[h] = 'F+' + (h + 1);
      if (method === 'linear') {
        forecast[h] = slope * xf + intercept;
      }
      var band = 1.96 * rmse * Math.sqrt(1 + (h + 1) / n);
      lower[h] = forecast[h] - band;
      upper[h] = forecast[h] + band;
    }

    return {
      ok: true,
      method: method,
      n: n,
      horizon: horizon,
      slope: slope,
      intercept: intercept,
      r2: r2,
      rmse: rmse,
      alpha: alpha,
      windowSize: k,
      xHistorical: xHist,
      yHistorical: yHist,
      fitted: fitted,
      xForecast: xForecast,
      forecast: forecast,
      lower: lower,
      upper: upper,
      labelsHistorical: labelsHist,
      labelsForecast: labelsForecast
    };
  }

  function renderForecastSvg(res) {
    if (!res || !res.ok) {
      return '<div class="' + NS + 'empty">Provide at least 2 numeric rows to plot forecast.</div>';
    }
    var W = 680, H = 260;
    var padL = 56, padR = 20, padT = 20, padB = 38;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;

    var allX = res.xHistorical.concat(res.xForecast);
    var allY = res.yHistorical.concat(res.forecast).concat(res.lower).concat(res.upper);
    var minX = Math.min.apply(null, allX);
    var maxX = Math.max.apply(null, allX);
    var minY = Math.min.apply(null, allY);
    var maxY = Math.max.apply(null, allY);
    if (maxX === minX) maxX = minX + 1;
    if (maxY === minY) { minY -= 1; maxY += 1; }
    var yPad = (maxY - minY) * 0.08;
    minY -= yPad;
    maxY += yPad;

    var sx = function (x) { return padL + ((x - minX) / (maxX - minX)) * plotW; };
    var sy = function (y) { return padT + plotH - ((y - minY) / (maxY - minY)) * plotH; };

    // Grid lines (4 horizontal ticks)
    var gridSvg = '';
    for (var g = 0; g <= 4; g++) {
      var gyVal = minY + (maxY - minY) * (g / 4);
      var gy = sy(gyVal);
      gridSvg += '<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '" stroke="#e2e8f0" stroke-dasharray="3,3" />';
      gridSvg += '<text x="' + (padL - 8) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#475569">' + esc(fmtNum(gyVal, 2)) + '</text>';
    }

    // Confidence band polygon
    var bandPts = [];
    for (var b = 0; b < res.xForecast.length; b++) {
      bandPts.push(sx(res.xForecast[b]).toFixed(1) + ',' + sy(res.upper[b]).toFixed(1));
    }
    for (var b2 = res.xForecast.length - 1; b2 >= 0; b2--) {
      bandPts.push(sx(res.xForecast[b2]).toFixed(1) + ',' + sy(res.lower[b2]).toFixed(1));
    }

    // Historical line
    var histPts = res.xHistorical.map(function (x, i) {
      return sx(x).toFixed(1) + ',' + sy(res.yHistorical[i]).toFixed(1);
    }).join(' ');

    // Forecast line starting from last historical point
    var fPtsArr = [sx(res.xHistorical[res.n - 1]).toFixed(1) + ',' + sy(res.yHistorical[res.n - 1]).toFixed(1)];
    for (var fi = 0; fi < res.xForecast.length; fi++) {
      fPtsArr.push(sx(res.xForecast[fi]).toFixed(1) + ',' + sy(res.forecast[fi]).toFixed(1));
    }

    // Fitted line
    var fitPts = [];
    for (var ft = 0; ft < res.fitted.length; ft++) {
      if (res.fitted[ft] != null && Number.isFinite(res.fitted[ft])) {
        fitPts.push(sx(res.xHistorical[ft]).toFixed(1) + ',' + sy(res.fitted[ft]).toFixed(1));
      }
    }

    var dots = res.xHistorical.map(function (x, i) {
      return '<circle cx="' + sx(x).toFixed(1) + '" cy="' + sy(res.yHistorical[i]).toFixed(1) + '" r="3" fill="#2563eb" />';
    }).join('');

    var fDots = res.xForecast.map(function (x, i) {
      return '<circle cx="' + sx(x).toFixed(1) + '" cy="' + sy(res.forecast[i]).toFixed(1) + '" r="3" fill="#d97706" />';
    }).join('');

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="' + NS + 'svg" role="img" aria-label="Time-series forecast chart">' +
      gridSvg +
      '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH) + '" stroke="#94a3b8" />' +
      '<line x1="' + padL + '" y1="' + padT + '" x2="' + padL + '" y2="' + (padT + plotH) + '" stroke="#94a3b8" />' +
      '<polygon points="' + bandPts.join(' ') + '" fill="rgba(217,119,6,0.18)" stroke="none" />' +
      (fitPts.length > 1 ? '<polyline fill="none" stroke="#10b981" stroke-width="1.5" stroke-dasharray="4,3" points="' + fitPts.join(' ') + '" />' : '') +
      '<polyline fill="none" stroke="#2563eb" stroke-width="2" points="' + histPts + '" />' +
      '<polyline fill="none" stroke="#d97706" stroke-width="2.2" stroke-dasharray="6,4" points="' + fPtsArr.join(' ') + '" />' +
      dots + fDots +
      '<text x="' + padL + '" y="' + (H - 12) + '" font-size="11" fill="#475569">Start: ' + esc(fmtNum(minX, 1)) + '</text>' +
      '<text x="' + (W - padR) + '" y="' + (H - 12) + '" text-anchor="end" font-size="11" fill="#475569">End: ' + esc(fmtNum(maxX, 1)) + '</text>' +
      '</svg>';
  }

  /* -------------------- 3. Visual XLOOKUP / VLOOKUP Formula Builder -------------------- */

  function formatExcelLiteral(v) {
    var s = String(v == null ? '' : v);
    if (/^[A-Za-z]+\d+$/.test(s.trim())) return s.trim().toUpperCase();
    if (isFiniteNum(s) && s.trim() !== '') return s.trim();
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function buildLookupFormula(opts) {
    var o = opts || {};
    var mode = o.mode === 'vlookup' ? 'vlookup' : 'xlookup';
    var lookupValue = String(o.lookupValue == null ? '' : o.lookupValue);
    var lookupColIdx = Math.max(0, Number(o.lookupColIdx) || 0);
    var returnColIdx = Math.max(0, Number(o.returnColIdx) || 0);
    var matchMode = o.matchMode === 'approx' ? 'approx' : 'exact';
    var ifNotFound = String(o.ifNotFound == null ? '"Not Found"' : o.ifNotFound).trim();
    var previewRows = Array.isArray(o.previewRows) ? o.previewRows : [];
    var rowStart = o.rowStart || 2;
    var rowEnd = o.rowEnd || Math.max(rowStart, rowStart + previewRows.length - 1);
    var colOffset = o.colOffset || 0;

    var lookupRange = o.lookupRange || (
      colToLetter(colOffset + lookupColIdx) + rowStart + ':' + colToLetter(colOffset + lookupColIdx) + rowEnd
    );
    var returnRange = o.returnRange || (
      colToLetter(colOffset + returnColIdx) + rowStart + ':' + colToLetter(colOffset + returnColIdx) + rowEnd
    );

    var formula = '';
    var error = '';
    var valExpr = formatExcelLiteral(lookupValue);

    if (mode === 'xlookup') {
      var mCode = matchMode === 'approx' ? '-1' : '0';
      var nf = ifNotFound || '"Not Found"';
      formula = '=XLOOKUP(' + valExpr + ',' + lookupRange + ',' + returnRange + ',' + nf + ',' + mCode + ')';
    } else {
      var minCol = Math.min(lookupColIdx, returnColIdx);
      var maxCol = Math.max(lookupColIdx, returnColIdx);
      var colIndex = (returnColIdx - lookupColIdx) + 1;
      if (returnColIdx < lookupColIdx) {
        error = 'VLOOKUP cannot look to the left of the lookup column. Switch to XLOOKUP or pick a return column to the right.';
      }
      var tableRange = o.tableRange || (
        colToLetter(colOffset + minCol) + rowStart + ':' + colToLetter(colOffset + maxCol) + rowEnd
      );
      var rangeLookup = matchMode === 'approx' ? 'TRUE' : 'FALSE';
      formula = '=VLOOKUP(' + valExpr + ',' + tableRange + ',' + Math.max(1, colIndex) + ',' + rangeLookup + ')';
    }

    // Live JS preview against active sheet rows
    var matched = false;
    var matchRowIndex = -1;
    var previewValue = mode === 'xlookup' ? ifNotFound.replace(/^"|"$/g, '') : '#N/A';

    if (!error && lookupValue !== '' && previewRows.length) {
      var targetLower = lookupValue.trim().toLowerCase();
      if (matchMode === 'exact') {
        for (var i = 0; i < previewRows.length; i++) {
          var cell = String(previewRows[i][lookupColIdx] == null ? '' : previewRows[i][lookupColIdx]).trim().toLowerCase();
          if (cell === targetLower) {
            matched = true;
            matchRowIndex = i;
            previewValue = String(previewRows[i][returnColIdx] == null ? '' : previewRows[i][returnColIdx]);
            break;
          }
        }
      } else {
        // Approximate match (largest value <= lookupValue)
        var targetNum = isFiniteNum(lookupValue) ? toNum(lookupValue) : NaN;
        var bestIdx = -1;
        var bestVal = null;
        for (var j = 0; j < previewRows.length; j++) {
          var cv = String(previewRows[j][lookupColIdx] == null ? '' : previewRows[j][lookupColIdx]).trim();
          if (Number.isFinite(targetNum) && isFiniteNum(cv)) {
            var cn = toNum(cv);
            if (cn <= targetNum && (bestVal === null || cn >= bestVal)) {
              bestVal = cn;
              bestIdx = j;
            }
          } else if (cv.toLowerCase() <= targetLower) {
            if (bestVal === null || cv.toLowerCase() >= bestVal) {
              bestVal = cv.toLowerCase();
              bestIdx = j;
            }
          }
        }
        if (bestIdx !== -1) {
          matched = true;
          matchRowIndex = bestIdx;
          previewValue = String(previewRows[bestIdx][returnColIdx] == null ? '' : previewRows[bestIdx][returnColIdx]);
        }
      }
    }

    return {
      formula: formula,
      previewValue: previewValue,
      matched: matched,
      matchRowIndex: matchRowIndex,
      error: error
    };
  }

  /* -------------------- Styles & Modal UI -------------------- */

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = '' +
      '#' + MODAL_ID + '{position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,0.58);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;}' +
      '.' + NS + 'dialog{width:100%;max-width:1080px;max-height:calc(100dvh - 24px);background:#fff;color:#0f172a;border-radius:14px;box-shadow:0 20px 50px rgba(15,23,42,0.28);display:flex;flex-direction:column;overflow:hidden;border:1px solid #cbd5e1;}' +
      '.' + NS + 'hdr{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:#0f172a;color:#f8fafc;}' +
      '.' + NS + 'title{font-size:16px;font-weight:700;margin:0;}' +
      '.' + NS + 'close{min-width:40px;min-height:40px;border:1px solid #334155;background:#1e293b;color:#f8fafc;border-radius:8px;cursor:pointer;font-size:18px;line-height:1;}' +
      '.' + NS + 'tabs{display:flex;flex-wrap:wrap;gap:6px;padding:10px 14px;background:#f1f5f9;border-bottom:1px solid #cbd5e1;}' +
      '.' + NS + 'tab{min-height:40px;padding:0 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:14px;font-weight:600;cursor:pointer;}' +
      '.' + NS + 'tab[aria-selected="true"]{background:#2563eb;color:#fff;border-color:#1d4ed8;}' +
      '.' + NS + 'body{padding:14px;overflow-y:auto;flex:1 1 auto;display:flex;flex-direction:column;gap:12px;}' +
      '.' + NS + 'status{padding:10px 12px;border-radius:8px;font-size:13px;background:#eff6ff;color:#1e3a8a;border:1px solid #bfdbfe;}' +
      '.' + NS + 'status.' + NS + 'err{background:#fef2f2;color:#991b1b;border-color:#fecaca;}' +
      '.' + NS + 'status.' + NS + 'ok{background:#ecfdf5;color:#065f46;border-color:#a7f3d0;}' +
      '.' + NS + 'row{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;}' +
      '.' + NS + 'field{display:flex;flex-direction:column;gap:4px;min-width:140px;flex:1 1 150px;}' +
      '.' + NS + 'label{font-size:12px;font-weight:600;color:#334155;}' +
      '.' + NS + 'input,.' + NS + 'select,.' + NS + 'textarea{min-height:40px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;color:#0f172a;background:#fff;box-sizing:border-box;width:100%;}' +
      '.' + NS + 'textarea{min-height:88px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px;}' +
      '.' + NS + 'btn{min-height:40px;padding:0 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap;}' +
      '.' + NS + 'btn.' + NS + 'pri{background:#2563eb;color:#fff;border-color:#1d4ed8;}' +
      '.' + NS + 'btn.' + NS + 'warn{background:#d97706;color:#fff;border-color:#b45309;}' +
      '.' + NS + 'card{border:1px solid #e2e8f0;border-radius:10px;padding:12px;background:#f8fafc;display:flex;flex-direction:column;gap:10px;}' +
      '.' + NS + 'chips{display:flex;flex-wrap:wrap;gap:6px;}' +
      '.' + NS + 'chip{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;min-height:36px;background:#e0e7ff;color:#1e3a8a;border-radius:999px;font-size:13px;font-weight:600;}' +
      '.' + NS + 'chipBtn{min-width:40px;min-height:40px;border:none;background:transparent;color:#1e3a8a;cursor:pointer;font-weight:700;font-size:15px;touch-action:manipulation;}' +
      '.' + NS + 'tableWrap{overflow:auto;max-height:280px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;}' +
      '.' + NS + 'table{width:100%;border-collapse:collapse;font-size:13px;}' +
      '.' + NS + 'table th,.' + NS + 'table td{border-bottom:1px solid #e2e8f0;border-right:1px solid #f1f5f9;padding:6px 8px;text-align:left;white-space:nowrap;}' +
      '.' + NS + 'table th{position:sticky;top:0;background:#f1f5f9;font-weight:700;color:#0f172a;}' +
      '.' + NS + 'metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;}' +
      '.' + NS + 'metric{background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;}' +
      '.' + NS + 'mLabel{font-size:11px;color:#475569;text-transform:uppercase;letter-spacing:.03em;}' +
      '.' + NS + 'mVal{font-size:16px;font-weight:700;color:#0f172a;margin-top:2px;}' +
      '.' + NS + 'svg{width:100%;height:auto;background:#fff;border:1px solid #e2e8f0;border-radius:8px;}' +
      '.' + NS + 'code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;background:#0f172a;color:#f8fafc;padding:10px 12px;border-radius:8px;font-size:13px;word-break:break-all;}' +
      '.' + NS + 'empty{padding:18px;text-align:center;color:#475569;font-size:13px;background:#fff;border:1px dashed #cbd5e1;border-radius:8px;}' +
      '@media (max-width:768px),(pointer:coarse){.' + NS + 'input,.' + NS + 'select,.' + NS + 'textarea{font-size:16px;}.' + NS + 'dialog{max-height:100dvh;border-radius:10px;}}';
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  function setStatus(msg, type) {
    state.statusMsg = msg || '';
    state.statusType = type || 'info';
  }

  function loadSourceData(preferSheet) {
    if (preferSheet) {
      var res = readActiveSheetData();
      if (res.ok && (res.headers.length || res.rows.length)) {
        state.sourceMode = 'sheet';
        state.headers = res.headers;
        state.rows = res.rows;
        state.meta = res.meta;
        setStatus('Loaded active sheet "' + res.meta.sheetName + '" (' + res.rows.length + ' rows, ' + res.headers.length + ' cols).', 'ok');
        syncDefaultCols();
        return;
      }
      if (!res.ok) {
        setStatus(res.reason, 'info');
      } else {
        setStatus('Active sheet is empty. Paste CSV/TSV below to start.', 'info');
      }
      state.sourceMode = 'paste';
    }
    var parsed = parseDelimitedText(state.rawPaste);
    state.headers = parsed.headers;
    state.rows = parsed.rows;
    syncDefaultCols();
  }

  function syncDefaultCols() {
    var colCount = state.headers.length;
    if (colCount <= 0) return;
    if (state.forecast.yCol >= colCount) state.forecast.yCol = colCount - 1;
    if (state.forecast.xCol >= colCount) state.forecast.xCol = -1;
    if (state.lookup.lookupCol >= colCount) state.lookup.lookupCol = 0;
    if (state.lookup.returnCol >= colCount) state.lookup.returnCol = Math.min(1, colCount - 1);
  }

  function getActivePipelineResult() {
    var fullInput = [];
    if (state.headers.length) fullInput.push(state.headers);
    for (var i = 0; i < state.rows.length; i++) fullInput.push(state.rows[i]);
    state.lastResult = runPipeline(fullInput, state.steps);
    return state.lastResult;
  }

  function colOptionsHtml(selected, includeNone, noneLabel) {
    var html = includeNone ? '<option value="-1"' + (selected === -1 ? ' selected' : '') + '>' + esc(noneLabel || 'Auto Index (1..N)') + '</option>' : '';
    for (var i = 0; i < state.headers.length; i++) {
      html += '<option value="' + i + '"' + (selected === i ? ' selected' : '') + '>' + esc(colToLetter(i) + ': ' + state.headers[i]) + '</option>';
    }
    return html;
  }

  function renderPreviewTable(headers, rows) {
    if (!headers || !headers.length) {
      return '<div class="' + NS + 'empty">No rows loaded. Load the active sheet or paste CSV/TSV data above.</div>';
    }
    var maxR = Math.min(rows.length, MAX_PREVIEW_ROWS);
    var html = '<div class="' + NS + 'tableWrap"><table class="' + NS + 'table"><thead><tr><th>#</th>';
    for (var c = 0; c < headers.length; c++) {
      html += '<th>' + esc(headers[c]) + '</th>';
    }
    html += '</tr></thead><tbody>';
    for (var r = 0; r < maxR; r++) {
      html += '<tr><td>' + (r + 1) + '</td>';
      for (var c2 = 0; c2 < headers.length; c2++) {
        html += '<td>' + esc(rows[r][c2] == null ? '' : rows[r][c2]) + '</td>';
      }
      html += '</tr>';
    }
    html += '</tbody></table></div>';
    if (rows.length > maxR) {
      html += '<div class="' + NS + 'label">Showing first ' + maxR + ' of ' + rows.length + ' rows.</div>';
    }
    return html;
  }

  function renderQueryTab() {
    var out = getActivePipelineResult();
    var stepChips = '';
    for (var i = 0; i < state.steps.length; i++) {
      var st = state.steps[i];
      var lbl = st.type;
      if (st.type === 'trim') lbl = 'Trim Whitespace';
      else if (st.type === 'dedupe') lbl = 'Deduplicate';
      else if (st.type === 'fillDown') lbl = 'Fill Down';
      else if (st.type === 'split') lbl = 'Split Col ' + colToLetter(st.col) + ' by "' + st.delimiter + '"';
      else if (st.type === 'regex') lbl = 'Regex /' + st.pattern + '/ → "' + st.replacement + '"';
      else if (st.type === 'unpivot') lbl = 'Unpivot (keep ' + (st.idCols.length) + ' ID)';
      stepChips += '<span class="' + NS + 'chip">' + esc((i + 1) + '. ' + lbl) +
        ' <button type="button" class="' + NS + 'chipBtn" data-rm-step="' + i + '" aria-label="Remove step">×</button></span>';
    }

    var warnHtml = out.stats.warnings.length
      ? '<div class="' + NS + 'status ' + NS + 'err">' + esc(out.stats.warnings.join(' | ')) + '</div>'
      : '';

    return '' +
      '<div class="' + NS + 'card">' +
        '<div class="' + NS + 'row">' +
          '<button type="button" class="' + NS + 'btn ' + NS + 'pri" data-action="reload-sheet">Reload Active Sheet</button>' +
          '<button type="button" class="' + NS + 'btn" data-action="parse-paste">Use Pasted CSV/TSV</button>' +
          '<button type="button" class="' + NS + 'btn" data-action="clear-steps">Clear Pipeline</button>' +
        '</div>' +
        '<div class="' + NS + 'field">' +
          '<label class="' + NS + 'label" for="' + NS + 'pasteBox">CSV / TSV Fallback Input</label>' +
          '<textarea id="' + NS + 'pasteBox" class="' + NS + 'textarea" placeholder="Paste CSV or TSV rows here (first row = headers)...">' + esc(state.rawPaste) + '</textarea>' +
        '</div>' +
      '</div>' +

      '<div class="' + NS + 'card">' +
        '<div class="' + NS + 'row">' +
          '<button type="button" class="' + NS + 'btn" data-add-step="trim">+ Trim & Clean</button>' +
          '<button type="button" class="' + NS + 'btn" data-add-step="dedupe">+ Deduplicate Rows</button>' +
          '<button type="button" class="' + NS + 'btn" data-add-step="fillDown">+ Fill Down Blanks</button>' +
        '</div>' +
        '<div class="' + NS + 'row">' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">Split Column</label><select id="' + NS + 'splitCol" class="' + NS + 'select">' + colOptionsHtml(0, false) + '</select></div>' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">Delimiter</label><input id="' + NS + 'splitDelim" class="' + NS + 'input" value="," /></div>' +
          '<button type="button" class="' + NS + 'btn" data-add-step="split">+ Split</button>' +
        '</div>' +
        '<div class="' + NS + 'row">' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">Regex Col</label><select id="' + NS + 'rxCol" class="' + NS + 'select"><option value="all">All Columns</option>' + colOptionsHtml(-99, false) + '</select></div>' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">Regex Pattern (ReDoS-guarded)</label><input id="' + NS + 'rxPat" class="' + NS + 'input" placeholder="e.g. \\s+" /></div>' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">Replacement</label><input id="' + NS + 'rxRep" class="' + NS + 'input" placeholder="e.g.  " /></div>' +
          '<div class="' + NS + 'field" style="max-width:96px;"><label class="' + NS + 'label">Flags</label><input id="' + NS + 'rxFlags" class="' + NS + 'input" value="g" /></div>' +
          '<button type="button" class="' + NS + 'btn" data-add-step="regex">+ Regex</button>' +
        '</div>' +
        '<div class="' + NS + 'row">' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">Unpivot ID Col</label><select id="' + NS + 'unpId" class="' + NS + 'select">' + colOptionsHtml(0, false) + '</select></div>' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">Attribute Header</label><input id="' + NS + 'unpAttr" class="' + NS + 'input" value="Attribute" /></div>' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">Value Header</label><input id="' + NS + 'unpVal" class="' + NS + 'input" value="Value" /></div>' +
          '<button type="button" class="' + NS + 'btn" data-add-step="unpivot">+ Unpivot Wide→Long</button>' +
        '</div>' +
        (stepChips ? '<div class="' + NS + 'chips">' + stepChips + '</div>' : '<div class="' + NS + 'label">No transform steps added yet.</div>') +
      '</div>' +

      warnHtml +
      '<div class="' + NS + 'metrics">' +
        '<div class="' + NS + 'metric"><div class="' + NS + 'mLabel">Input Rows</div><div class="' + NS + 'mVal">' + out.stats.inputRows + '</div></div>' +
        '<div class="' + NS + 'metric"><div class="' + NS + 'mLabel">Output Rows</div><div class="' + NS + 'mVal">' + out.stats.outputRows + '</div></div>' +
        '<div class="' + NS + 'metric"><div class="' + NS + 'mLabel">Output Cols</div><div class="' + NS + 'mVal">' + out.headers.length + '</div></div>' +
        '<div class="' + NS + 'metric"><div class="' + NS + 'mLabel">Steps Applied</div><div class="' + NS + 'mVal">' + out.stats.stepsApplied + '</div></div>' +
      '</div>' +

      renderPreviewTable(out.headers, out.rows) +

      '<div class="' + NS + 'row">' +
        '<button type="button" class="' + NS + 'btn ' + NS + 'pri" data-action="apply-query">Apply to Active Sheet</button>' +
        '<button type="button" class="' + NS + 'btn" data-action="export-csv">Export Safe RFC-4180 CSV</button>' +
      '</div>';
  }

  function buildForecastFromState() {
    var f = state.forecast;
    var yVals = [];
    var xVals = [];
    var labels = [];
    for (var i = 0; i < state.rows.length; i++) {
      var yCell = state.rows[i][f.yCol];
      if (!isFiniteNum(yCell)) continue;
      if (f.xCol >= 0) {
        var xCell = state.rows[i][f.xCol];
        if (!isFiniteNum(xCell)) continue;
        xVals.push(toNum(xCell));
      } else {
        xVals.push(i + 1);
      }
      yVals.push(toNum(yCell));
      labels.push(String(f.xCol >= 0 ? state.rows[i][f.xCol] : (i + 1)));
    }
    var out = computeForecast({
      xValues: xVals,
      yValues: yVals,
      labels: labels,
      method: f.method,
      alpha: f.alpha,
      windowSize: f.windowSize,
      horizon: f.horizon
    });
    f.lastOut = out;
    return out;
  }

  function renderForecastTab() {
    var f = state.forecast;
    var out = buildForecastFromState();
    var metrics = out.ok
      ? '<div class="' + NS + 'metrics">' +
          '<div class="' + NS + 'metric"><div class="' + NS + 'mLabel">Linear Trend</div><div class="' + NS + 'mVal" style="font-size:13px;">y = ' + fmtNum(out.slope, 3) + 'x + ' + fmtNum(out.intercept, 3) + '</div></div>' +
          '<div class="' + NS + 'metric"><div class="' + NS + 'mLabel">R²</div><div class="' + NS + 'mVal">' + fmtNum(out.r2, 4) + '</div></div>' +
          '<div class="' + NS + 'metric"><div class="' + NS + 'mLabel">RMSE</div><div class="' + NS + 'mVal">' + fmtNum(out.rmse, 3) + '</div></div>' +
          '<div class="' + NS + 'metric"><div class="' + NS + 'mLabel">Next Period</div><div class="' + NS + 'mVal">' + fmtNum(out.forecast[0], 3) + '</div></div>' +
        '</div>'
      : '<div class="' + NS + 'status ' + NS + 'err">' + esc(out.error) + '</div>';

    var fRowsHtml = '';
    if (out.ok) {
      fRowsHtml = '<div class="' + NS + 'tableWrap"><table class="' + NS + 'table"><thead><tr><th>Period</th><th>X</th><th>Forecast</th><th>Lower 95%</th><th>Upper 95%</th></tr></thead><tbody>';
      for (var i = 0; i < out.forecast.length; i++) {
        fRowsHtml += '<tr><td>' + esc(out.labelsForecast[i]) + '</td><td>' + esc(fmtNum(out.xForecast[i], 2)) + '</td><td>' + esc(fmtNum(out.forecast[i], 3)) + '</td><td>' + esc(fmtNum(out.lower[i], 3)) + '</td><td>' + esc(fmtNum(out.upper[i], 3)) + '</td></tr>';
      }
      fRowsHtml += '</tbody></table></div>';
    }

    return '' +
      '<div class="' + NS + 'card">' +
        '<div class="' + NS + 'row">' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">X Column</label><select id="' + NS + 'fcX" class="' + NS + 'select">' + colOptionsHtml(f.xCol, true, 'Auto Index (1..N)') + '</select></div>' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">Y Series Column</label><select id="' + NS + 'fcY" class="' + NS + 'select">' + colOptionsHtml(f.yCol, false) + '</select></div>' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">Model</label><select id="' + NS + 'fcMethod" class="' + NS + 'select">' +
            '<option value="linear"' + (f.method === 'linear' ? ' selected' : '') + '>Linear Trend (OLS)</option>' +
            '<option value="ema"' + (f.method === 'ema' ? ' selected' : '') + '>Exponential Smoothing (α)</option>' +
            '<option value="sma"' + (f.method === 'sma' ? ' selected' : '') + '>Moving Average (k)</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="' + NS + 'row">' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">Horizon N (1–24): <strong id="' + NS + 'fcHVal">' + f.horizon + '</strong></label><input id="' + NS + 'fcHorizon" type="range" min="1" max="24" step="1" value="' + f.horizon + '" class="' + NS + 'input" /></div>' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">Smoothing α (0.1–0.9): <strong id="' + NS + 'fcAVal">' + f.alpha + '</strong></label><input id="' + NS + 'fcAlpha" type="range" min="0.1" max="0.9" step="0.05" value="' + f.alpha + '" class="' + NS + 'input" /></div>' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">MA Window k (2–12): <strong id="' + NS + 'fcKVal">' + f.windowSize + '</strong></label><input id="' + NS + 'fcWin" type="range" min="2" max="12" step="1" value="' + f.windowSize + '" class="' + NS + 'input" /></div>' +
        '</div>' +
      '</div>' +
      metrics +
      renderForecastSvg(out) +
      fRowsHtml +
      '<div class="' + NS + 'row">' +
        '<button type="button" class="' + NS + 'btn ' + NS + 'warn" data-action="append-forecast">Append Forecast Rows to Sheet</button>' +
      '</div>';
  }

  function renderLookupTab() {
    var lk = state.lookup;
    var rStart = state.meta.baseZero ? state.meta.rowOffset + 2 : state.meta.rowOffset + 1;
    var built = buildLookupFormula({
      mode: lk.mode,
      lookupValue: lk.lookupValue,
      lookupColIdx: lk.lookupCol,
      returnColIdx: lk.returnCol,
      matchMode: lk.matchMode,
      ifNotFound: lk.ifNotFound,
      previewRows: state.rows,
      rowStart: rStart,
      colOffset: state.meta.baseZero ? state.meta.colOffset : Math.max(0, state.meta.colOffset - 1)
    });

    return '' +
      '<div class="' + NS + 'card">' +
        '<div class="' + NS + 'row">' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">Formula Type</label><select id="' + NS + 'lkMode" class="' + NS + 'select">' +
            '<option value="xlookup"' + (lk.mode === 'xlookup' ? ' selected' : '') + '>XLOOKUP (Modern)</option>' +
            '<option value="vlookup"' + (lk.mode === 'vlookup' ? ' selected' : '') + '>VLOOKUP (Legacy)</option>' +
          '</select></div>' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">Lookup Value or Cell Ref</label><input id="' + NS + 'lkVal" class="' + NS + 'input" value="' + esc(lk.lookupValue) + '" placeholder="e.g. A2 or Widget" /></div>' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">Match Mode</label><select id="' + NS + 'lkMatch" class="' + NS + 'select">' +
            '<option value="exact"' + (lk.matchMode === 'exact' ? ' selected' : '') + '>Exact Match</option>' +
            '<option value="approx"' + (lk.matchMode === 'approx' ? ' selected' : '') + '>Approximate (≤)</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="' + NS + 'row">' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">Lookup Column</label><select id="' + NS + 'lkCol" class="' + NS + 'select">' + colOptionsHtml(lk.lookupCol, false) + '</select></div>' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">Return Column</label><select id="' + NS + 'lkRet" class="' + NS + 'select">' + colOptionsHtml(lk.returnCol, false) + '</select></div>' +
          '<div class="' + NS + 'field"><label class="' + NS + 'label">If Not Found (XLOOKUP)</label><input id="' + NS + 'lkNF" class="' + NS + 'input" value="' + esc(lk.ifNotFound) + '" /></div>' +
        '</div>' +
      '</div>' +

      (built.error ? '<div class="' + NS + 'status ' + NS + 'err">' + esc(built.error) + '</div>' : '') +
      '<div class="' + NS + 'card">' +
        '<div class="' + NS + 'label">Generated Excel Formula</div>' +
        '<div class="' + NS + 'code" id="' + NS + 'lkFormula">' + esc(built.formula) + '</div>' +
        '<div class="' + NS + 'metrics">' +
          '<div class="' + NS + 'metric"><div class="' + NS + 'mLabel">Live Preview Result</div><div class="' + NS + 'mVal">' + esc(built.previewValue) + '</div></div>' +
          '<div class="' + NS + 'metric"><div class="' + NS + 'mLabel">Status</div><div class="' + NS + 'mVal">' + (built.matched ? ('Row ' + (built.matchRowIndex + 1)) : 'No Match') + '</div></div>' +
        '</div>' +
        '<div class="' + NS + 'row">' +
          '<button type="button" class="' + NS + 'btn ' + NS + 'pri" data-action="copy-formula">Copy Formula</button>' +
          '<div class="' + NS + 'field" style="max-width:140px;"><input id="' + NS + 'lkTarget" class="' + NS + 'input" value="' + esc(lk.targetCell) + '" placeholder="Cell (e.g. F2)" /></div>' +
          '<button type="button" class="' + NS + 'btn" data-action="insert-formula">Insert Into Sheet Cell</button>' +
        '</div>' +
      '</div>';
  }

  function renderModalContent() {
    var modal = document.getElementById(MODAL_ID);
    if (!modal) return;
    var statusCls = state.statusType === 'err' ? (NS + 'err') : (state.statusType === 'ok' ? (NS + 'ok') : '');
    var bodyHtml = state.tab === 'forecast'
      ? renderForecastTab()
      : (state.tab === 'lookup' ? renderLookupTab() : renderQueryTab());

    modal.innerHTML = '' +
      '<div class="' + NS + 'dialog" role="dialog" aria-modal="true" aria-label="Sheet Power Query, Regex Cleaner & Forecasting Lab">' +
        '<div class="' + NS + 'hdr">' +
          '<h2 class="' + NS + 'title">Sheet Power Query, Regex Cleaner &amp; Forecasting Lab</h2>' +
          '<button type="button" class="' + NS + 'close" data-action="close" aria-label="Close">×</button>' +
        '</div>' +
        '<div class="' + NS + 'tabs" role="tablist">' +
          '<button type="button" class="' + NS + 'tab" role="tab" aria-selected="' + (state.tab === 'query') + '" data-tab="query">Power Query</button>' +
          '<button type="button" class="' + NS + 'tab" role="tab" aria-selected="' + (state.tab === 'forecast') + '" data-tab="forecast">Forecast &amp; Regression</button>' +
          '<button type="button" class="' + NS + 'tab" role="tab" aria-selected="' + (state.tab === 'lookup') + '" data-tab="lookup">XLOOKUP / VLOOKUP</button>' +
        '</div>' +
        '<div class="' + NS + 'body">' +
          (state.statusMsg ? '<div class="' + NS + 'status ' + statusCls + '">' + esc(state.statusMsg) + '</div>' : '') +
          bodyHtml +
        '</div>' +
      '</div>';
  }

  function handleModalClick(e) {
    var target = e.target;
    if (!target || typeof target.closest !== 'function') return;

    if (target.id === MODAL_ID) {
      close();
      return;
    }

    var tabBtn = target.closest('[data-tab]');
    if (tabBtn) {
      state.tab = tabBtn.getAttribute('data-tab') || 'query';
      renderModalContent();
      return;
    }

    var rmBtn = target.closest('[data-rm-step]');
    if (rmBtn) {
      var idx = Number(rmBtn.getAttribute('data-rm-step'));
      if (Number.isInteger(idx) && idx >= 0 && idx < state.steps.length) {
        state.steps.splice(idx, 1);
        renderModalContent();
      }
      return;
    }

    var addBtn = target.closest('[data-add-step]');
    if (addBtn) {
      var type = addBtn.getAttribute('data-add-step');
      if (type === 'trim' || type === 'dedupe' || type === 'fillDown') {
        state.steps.push({ type: type });
      } else if (type === 'split') {
        var sc = document.getElementById(NS + 'splitCol');
        var sd = document.getElementById(NS + 'splitDelim');
        state.steps.push({ type: 'split', col: sc ? Number(sc.value) : 0, delimiter: sd ? sd.value : ',' });
      } else if (type === 'regex') {
        var rc = document.getElementById(NS + 'rxCol');
        var rp = document.getElementById(NS + 'rxPat');
        var rr = document.getElementById(NS + 'rxRep');
        var rf = document.getElementById(NS + 'rxFlags');
        var pat = rp ? rp.value : '';
        var chk = validateSafeRegex(pat, rf ? rf.value : 'g');
        if (!chk.ok) {
          setStatus(chk.error, 'err');
          renderModalContent();
          return;
        }
        state.steps.push({
          type: 'regex',
          col: rc && rc.value !== 'all' ? Number(rc.value) : 'all',
          pattern: pat,
          replacement: rr ? rr.value : '',
          flags: rf ? rf.value : 'g'
        });
      } else if (type === 'unpivot') {
        var ui = document.getElementById(NS + 'unpId');
        var ua = document.getElementById(NS + 'unpAttr');
        var uv = document.getElementById(NS + 'unpVal');
        state.steps.push({
          type: 'unpivot',
          idCols: [ui ? Number(ui.value) : 0],
          attrName: ua && ua.value ? ua.value : 'Attribute',
          valueName: uv && uv.value ? uv.value : 'Value'
        });
      }
      setStatus('Added transform step: ' + type, 'ok');
      renderModalContent();
      return;
    }

    var actBtn = target.closest('[data-action]');
    if (!actBtn) return;
    var action = actBtn.getAttribute('data-action');

    if (action === 'close') {
      close();
    } else if (action === 'reload-sheet') {
      loadSourceData(true);
      renderModalContent();
    } else if (action === 'parse-paste') {
      var box = document.getElementById(NS + 'pasteBox');
      if (box) state.rawPaste = box.value;
      loadSourceData(false);
      setStatus('Loaded pasted CSV/TSV (' + state.rows.length + ' rows, ' + state.headers.length + ' cols).', 'ok');
      renderModalContent();
    } else if (action === 'clear-steps') {
      state.steps = [];
      setStatus('Cleared pipeline steps.', 'info');
      renderModalContent();
    } else if (action === 'apply-query') {
      var res = state.lastResult || getActivePipelineResult();
      var wr = writeGridToActiveSheet(res.headers, res.rows, { append: false });
      if (wr.ok) {
        state.headers = res.headers.slice();
        state.rows = cloneGrid(res.rows);
        state.steps = [];
        setStatus('Applied transformed table to active sheet.', 'ok');
      } else {
        setStatus(wr.error, 'err');
      }
      renderModalContent();
    } else if (action === 'export-csv') {
      var exp = state.lastResult || getActivePipelineResult();
      downloadCsv('sds_power_query_export.csv', exp.headers, exp.rows);
      setStatus('Exported formula-safe RFC-4180 CSV.', 'ok');
      renderModalContent();
    } else if (action === 'append-forecast') {
      var fc = state.forecast.lastOut || buildForecastFromState();
      if (!fc.ok) {
        setStatus(fc.error, 'err');
        renderModalContent();
        return;
      }
      var appendRows = [];
      var width = Math.max(2, state.headers.length);
      for (var fi = 0; fi < fc.forecast.length; fi++) {
        var r = new Array(width).fill('');
        if (state.forecast.xCol >= 0 && state.forecast.xCol < width) {
          r[state.forecast.xCol] = fmtNum(fc.xForecast[fi], 2);
        } else {
          r[0] = fc.labelsForecast[fi];
        }
        r[state.forecast.yCol] = fmtNum(fc.forecast[fi], 4);
        appendRows.push(r);
      }
      var awr = writeGridToActiveSheet(state.headers, appendRows, { append: true });
      if (awr.ok) {
        for (var ai = 0; ai < appendRows.length; ai++) state.rows.push(appendRows[ai]);
        setStatus('Appended ' + appendRows.length + ' forecast rows to active sheet.', 'ok');
      } else {
        setStatus(awr.error, 'err');
      }
      renderModalContent();
    } else if (action === 'copy-formula') {
      var fEl = document.getElementById(NS + 'lkFormula');
      var txt = fEl ? fEl.textContent : '';
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(txt).then(function () {
          setStatus('Formula copied to clipboard.', 'ok');
          renderModalContent();
        }).catch(function () {
          setStatus('Copy failed; select formula text manually.', 'err');
          renderModalContent();
        });
      } else {
        setStatus('Clipboard API unavailable; select formula text manually.', 'info');
        renderModalContent();
      }
    } else if (action === 'insert-formula') {
      var tEl = document.getElementById(NS + 'lkTarget');
      var cellRef = tEl ? tEl.value.trim().toUpperCase() : '';
      var fEl2 = document.getElementById(NS + 'lkFormula');
      var formulaTxt = fEl2 ? fEl2.textContent : '';
      var api = getSheetApi();
      if (!api || typeof api.activeSheet !== 'function' || !api.activeSheet()) {
        setStatus('No active sheet available to insert formula.', 'err');
        renderModalContent();
        return;
      }
      if (!/^[A-Z]+\d+$/.test(cellRef)) {
        setStatus('Enter a valid cell reference like F2.', 'err');
        renderModalContent();
        return;
      }
      var sh = api.activeSheet();
      if (typeof api.pushUndoSnapshot === 'function') {
        try { api.pushUndoSnapshot(); } catch (_) { /* ignore */ }
      } else if (typeof api.pushUndo === 'function') {
        try { api.pushUndo('Insert Lookup Formula'); } catch (_) { /* ignore */ }
      }
      if (!sh.cells || typeof sh.cells !== 'object') sh.cells = makeMap();
      var targetKey = cellRef;
      if (typeof api.parseCellRef === 'function' && typeof api.cellKey === 'function') {
        var refObj = api.parseCellRef(cellRef);
        if (refObj && typeof refObj.row === 'number' && typeof refObj.col === 'number') {
          targetKey = api.cellKey(refObj.row, refObj.col);
        }
      }
      sh.cells[targetKey] = formulaTxt;
      if (typeof api.recalcAndRender === 'function') {
        try { api.recalcAndRender(); } catch (_) { /* ignore */ }
      } else if (typeof api.renderAll === 'function') {
        try { api.renderAll(); } catch (_) { /* ignore */ }
      }
      if (typeof api.scheduleSave === 'function') {
        try { api.scheduleSave(); } catch (_) { /* ignore */ }
      }
      setStatus('Inserted formula into ' + cellRef + '.', 'ok');
      renderModalContent();
    }
  }

  function handleModalInput(e) {
    var el = e.target;
    if (!el || !el.id) return;
    if (el.id === NS + 'pasteBox') {
      state.rawPaste = el.value;
    } else if (el.id === NS + 'fcX') {
      state.forecast.xCol = Number(el.value);
      renderModalContent();
    } else if (el.id === NS + 'fcY') {
      state.forecast.yCol = Number(el.value);
      renderModalContent();
    } else if (el.id === NS + 'fcMethod') {
      state.forecast.method = el.value;
      renderModalContent();
    } else if (el.id === NS + 'fcHorizon') {
      state.forecast.horizon = Number(el.value);
      renderModalContent();
    } else if (el.id === NS + 'fcAlpha') {
      state.forecast.alpha = Number(el.value);
      renderModalContent();
    } else if (el.id === NS + 'fcWin') {
      state.forecast.windowSize = Number(el.value);
      renderModalContent();
    } else if (el.id === NS + 'lkMode') {
      state.lookup.mode = el.value;
      renderModalContent();
    } else if (el.id === NS + 'lkVal') {
      state.lookup.lookupValue = el.value;
      renderModalContent();
    } else if (el.id === NS + 'lkMatch') {
      state.lookup.matchMode = el.value;
      renderModalContent();
    } else if (el.id === NS + 'lkCol') {
      state.lookup.lookupCol = Number(el.value);
      renderModalContent();
    } else if (el.id === NS + 'lkRet') {
      state.lookup.returnCol = Number(el.value);
      renderModalContent();
    } else if (el.id === NS + 'lkNF') {
      state.lookup.ifNotFound = el.value;
      renderModalContent();
    } else if (el.id === NS + 'lkTarget') {
      state.lookup.targetCell = el.value;
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Escape') close();
  }

  /* -------------------- Public API -------------------- */

  function open(tabName) {
    injectStyles();
    if (tabName === 'forecast' || tabName === 'lookup' || tabName === 'query') {
      state.tab = tabName;
    }
    loadSourceData(true);

    var modal = document.getElementById(MODAL_ID);
    if (!modal) {
      modal = document.createElement('div');
      modal.id = MODAL_ID;
      modal.addEventListener('click', handleModalClick);
      modal.addEventListener('change', handleModalInput);
      modal.addEventListener('input', function (ev) {
        if (ev.target && ev.target.id === NS + 'pasteBox') {
          state.rawPaste = ev.target.value;
        } else if (ev.target && (ev.target.id === NS + 'fcHorizon' || ev.target.id === NS + 'fcAlpha' || ev.target.id === NS + 'fcWin')) {
          handleModalInput(ev);
        }
      });
      document.body.appendChild(modal);
    }
    document.addEventListener('keydown', handleKeyDown);
    renderModalContent();
  }

  function close() {
    var modal = document.getElementById(MODAL_ID);
    if (modal && modal.parentNode) {
      modal.parentNode.removeChild(modal);
    }
    document.removeEventListener('keydown', handleKeyDown);
  }

  window.__sdsR4SheetQuery = {
    open: open,
    close: close,
    runPipeline: runPipeline,
    computeForecast: computeForecast,
    buildLookupFormula: buildLookupFormula
  };

  function registerCommand() {
    if (window.SDSCmd && typeof window.SDSCmd.register === 'function') {
      window.SDSCmd.register({
        id: 'r4-open-sheet-query',
        label: 'Sheet: Power Query, Regex Cleaner & Forecasting Lab',
        category: 'Sheets',
        module: 'sheet',
        keywords: 'power query transform clean dedupe unpivot regex forecast regression trend xlookup vlookup',
        run: function () { open('query'); }
      });
      return true;
    }
    return false;
  }

  if (!registerCommand() && typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('DOMContentLoaded', registerCommand, { once: true });
  }
})();

/* ===== WAVE 5 PACK: r5_02_sheet_financial_scientific_lab.js ===== */
/*!
 * SDS PDF Studio — Wave 5 Pack #2
 * r5_02_sheet_financial_scientific_lab.js
 * 100% offline, zero-dependency self-contained IIFE.
 *
 * 5 Large Engines:
 *   1. Loan / Mortgage Amortization Schedule Builder
 *   2. NPV / IRR / XIRR / MIRR / Payback Cashflow Studio
 *   3. Matrix Operations Lab (Det, Inv, Transpose, Mul, Trace, Rank, Solve Ax=b)
 *   4. Unit-Aware Engineering & Scientific Converter (11 categories + batch column)
 *   5. Statistical Outlier & Anomaly Detector (IQR + Z-score + inline SVG plot)
 *
 * 15 Atomic Column Transforms:
 *   running_total, pct_of_total, row_delta, row_pct_growth, z_score, min_max,
 *   dense_rank, percentile_rank, equal_width_bins, clean_currency, round_sigfigs,
 *   fiscal_quarter, date_diff_days, dedupe_rows, transpose_range
 *
 * Exports: window.__sdsR5SheetFinLab
 * Command: r5-open-sheet-finlab (module: 'sheet')
 */
(function () {
  'use strict';

  var NS = 'r5SFin_';
  var MODAL_ID = NS + 'modal';
  var STYLE_ID = NS + 'style';
  var BLOB_REVOKE_MS = 45000;
  var CELL_KEY_RE = /^(\d+),(\d+)$/;
  var SAFE_NUM_RE = /^[ \t]*-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?[ \t]*$/;
  var keydownBound = false;

  /* ------------------------------------------------------------------ */
  /* Utilities & Host Sheet Studio (__sdsV6S5) Contract                 */
  /* ------------------------------------------------------------------ */

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtNum(n, dec) {
    if (n == null || !isFinite(n)) return '—';
    var d = typeof dec === 'number' ? dec : 2;
    return Number(n).toLocaleString('en-US', {
      minimumFractionDigits: d,
      maximumFractionDigits: d
    });
  }

  function fmtCompact(n) {
    if (n == null || !isFinite(n)) return '—';
    var abs = Math.abs(n);
    if (abs === 0) return '0';
    if (abs >= 1e9 || abs < 1e-5) return n.toExponential(4);
    if (Number.isInteger(n)) return String(n);
    return Number(n.toPrecision(10)).toString();
  }

  function parseCleanNumber(raw) {
    if (typeof raw === 'number') return isFinite(raw) ? raw : NaN;
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return NaN;
    var neg = false;
    if (/^\(.*\)$/.test(s)) {
      neg = true;
      s = s.slice(1, -1).trim();
    }
    s = s.replace(/[₹$€£¥,\s]/g, '');
    if (!s) return NaN;
    var n = Number(s);
    if (!isFinite(n)) return NaN;
    return neg ? -n : n;
  }

  function parseDateFlexible(raw) {
    if (raw instanceof Date && !isNaN(raw.getTime())) {
      return new Date(Date.UTC(raw.getUTCFullYear(), raw.getUTCMonth(), raw.getUTCDate()));
    }
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return null;
    // ISO YYYY-MM-DD or YYYY/MM/DD
    var m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/);
    if (m) {
      var d1 = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
      return isNaN(d1.getTime()) ? null : d1;
    }
    // DD/MM/YYYY or DD-MM-YYYY
    m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/);
    if (m) {
      var a = +m[1], b = +m[2], y = +m[3];
      var month = b <= 12 ? b : a;
      var day = b <= 12 ? a : b;
      var d2 = new Date(Date.UTC(y, month - 1, day));
      return isNaN(d2.getTime()) ? null : d2;
    }
    var parsed = new Date(s);
    if (isNaN(parsed.getTime())) return null;
    return new Date(Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()));
  }

  function formatISODate(d) {
    if (!d || isNaN(d.getTime())) return '';
    var y = d.getUTCFullYear();
    var m = String(d.getUTCMonth() + 1).padStart(2, '0');
    var day = String(d.getUTCDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function csvSafeCell(val) {
    var s = String(val == null ? '' : val);
    if (!SAFE_NUM_RE.test(s) && /^[ \t\r\n]*[=+\-@\t\r\n]/.test(s)) {
      s = "'" + s;
    }
    if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function downloadCsv(filename, rows) {
    var lines = rows.map(function (r) {
      return r.map(csvSafeCell).join(',');
    });
    var csv = '\uFEFF' + lines.join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || 'export.csv';
    document.body.appendChild(a);
    a.click();
    if (a.parentNode) a.parentNode.removeChild(a);
    setTimeout(function () {
      try { URL.revokeObjectURL(url); } catch (_) {}
    }, BLOB_REVOKE_MS);
  }

  function getSheetApi() {
    return (typeof window !== 'undefined' && window.__sdsV6S5) ? window.__sdsV6S5 : null;
  }

  function getActiveSheet() {
    var api = getSheetApi();
    if (!api) return null;
    if (typeof api.activeSheet === 'function') {
      try { return api.activeSheet() || null; } catch (_) { return null; }
    }
    if (typeof api.getActiveSheet === 'function') {
      try { return api.getActiveSheet() || null; } catch (_) { return null; }
    }
    if (api.activeSheet && typeof api.activeSheet === 'object') return api.activeSheet;
    if (typeof api.getState === 'function') {
      try {
        var st = api.getState();
        if (st && st.wb && Array.isArray(st.wb.sheets)) {
          return st.wb.sheets.find(function (sh) { return sh.id === st.wb.activeSheetId; }) || st.wb.sheets[0] || null;
        }
      } catch (_) {}
    }
    if (api.state && api.state.sheets) {
      var idx = api.state.activeIndex || 0;
      return api.state.sheets[idx] || null;
    }
    if (Array.isArray(api.sheets) && api.sheets.length) return api.sheets[0];
    return null;
  }

  function cellKey(api, r, c) {
    if (api && typeof api.cellKey === 'function') return api.cellKey(r, c);
    return r + ',' + c;
  }

  function readActiveSheetGrid() {
    var sheet = getActiveSheet();
    if (!sheet || !sheet.cells || typeof sheet.cells !== 'object') {
      return { ok: false, error: 'No active Sheet Studio sheet found.', headers: [], rows: [], maxRow: 0, maxCol: 0, raw: [] };
    }
    var maxR = -1, maxC = -1;
    var entries = [];
    var keys = Object.keys(sheet.cells);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var m = CELL_KEY_RE.exec(k);
      if (!m) continue;
      var r = +m[1], c = +m[2];
      var v = sheet.cells[k];
      if (v != null && String(v) !== '') {
        if (r > maxR) maxR = r;
        if (c > maxC) maxC = c;
        entries.push([r, c, String(v)]);
      }
    }
    if (maxR < 0 || maxC < 0) {
      return { ok: false, error: 'Active sheet is empty.', headers: [], rows: [], maxRow: 0, maxCol: 0, raw: [] };
    }
    var R = Math.min(maxR + 1, 5000);
    var C = Math.min(maxC + 1, 100);
    var grid = new Array(R);
    for (var ri = 0; ri < R; ri++) grid[ri] = new Array(C).fill('');
    for (var j = 0; j < entries.length; j++) {
      var e = entries[j];
      if (e[0] < R && e[1] < C) grid[e[0]][e[1]] = e[2];
    }
    return {
      ok: true,
      headers: grid[0].slice(),
      rows: grid.slice(1),
      raw: grid,
      maxRow: R - 1,
      maxCol: C - 1,
      name: sheet.name || 'Sheet1'
    };
  }

  function writeGridToSheet(rows2D, startRow, startCol) {
    var api = getSheetApi();
    var sheet = getActiveSheet();
    if (!api || !sheet) {
      return { ok: false, error: 'Sheet Studio (__sdsV6S5) is not active.' };
    }
    if (!sheet.cells || typeof sheet.cells !== 'object') sheet.cells = {};
    var sr = Math.max(0, startRow | 0);
    var sc = Math.max(0, startCol | 0);
    if (typeof api.pushUndoSnapshot === 'function') {
      try { api.pushUndoSnapshot(); } catch (_) {}
    }
    var written = 0;
    for (var r = 0; r < rows2D.length; r++) {
      var row = rows2D[r];
      if (!Array.isArray(row)) continue;
      for (var c = 0; c < row.length; c++) {
        var key = cellKey(api, sr + r, sc + c);
        sheet.cells[key] = row[c] == null ? '' : String(row[c]);
        written++;
      }
    }
    if (typeof api.recalcAndRender === 'function') {
      try { api.recalcAndRender(); } catch (_) {}
    }
    if (typeof api.scheduleSave === 'function') {
      try { api.scheduleSave(); } catch (_) {}
    }
    return { ok: true, cellsWritten: written, rows: rows2D.length, cols: rows2D[0] ? rows2D[0].length : 0 };
  }

  function findNextFreeCol() {
    var g = readActiveSheetGrid();
    return g.ok ? g.maxCol + 1 : 0;
  }

  /* ------------------------------------------------------------------ */
  /* ENGINE 1: Loan / Mortgage Amortization Schedule Builder              */
  /* ------------------------------------------------------------------ */

  function addPeriodDate(d, frequency, steps) {
    var out = new Date(d.getTime());
    if (frequency === 'biweekly') {
      out.setUTCDate(out.getUTCDate() + 14 * steps);
    } else if (frequency === 'quarterly') {
      out.setUTCMonth(out.getUTCMonth() + 3 * steps);
    } else if (frequency === 'annual') {
      out.setUTCFullYear(out.getUTCFullYear() + steps);
    } else {
      out.setUTCMonth(out.getUTCMonth() + steps);
    }
    return out;
  }

  function buildAmortization(opts) {
    opts = opts || {};
    var principal = Number(opts.principal);
    var annualRate = Number(opts.annualRate || 0);
    var term = Number(opts.term);
    var termUnit = opts.termUnit === 'months' ? 'months' : 'years';
    var extraRaw = Number(opts.extraPayment);
    var extraPayment = (opts.extraPayment === '' || opts.extraPayment == null) ? 0 : extraRaw;
    if (!isFinite(extraPayment) || extraPayment < 0) return { error: 'Extra payment must be 0 or higher.' };
    var frequency = opts.frequency || 'monthly';
    var ppy = frequency === 'biweekly' ? 26 : frequency === 'quarterly' ? 4 : frequency === 'annual' ? 1 : 12;
    if (!isFinite(principal) || principal <= 0) return { error: 'Principal must be greater than 0.' };
    if (!isFinite(annualRate) || annualRate < 0) return { error: 'Annual rate must be 0 or higher.' };
    if (!isFinite(term) || term <= 0) return { error: 'Term must be greater than 0.' };

    var totalPeriods = termUnit === 'years'
      ? Math.max(1, Math.min(1200, Math.round(term * ppy)))
      : Math.max(1, Math.min(1200, Math.round((term / 12) * ppy)));
    var r = (annualRate / 100) / ppy;
    var basePayment = Math.abs(r) < 1e-12
      ? principal / totalPeriods
      : principal * r * Math.pow(1 + r, totalPeriods) / Math.expm1(totalPeriods * Math.log1p(r));

    var startDate = parseDateFlexible(opts.startDate) || new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()));

    function runSim(extra) {
      var bal = principal;
      var cumInt = 0;
      var rows = [];
      for (var p = 1; p <= totalPeriods && bal > 1e-6; p++) {
        var interest = bal * r;
        var scheduledPrin = basePayment - interest;
        var actualExtra = extra;
        var principalPaid = scheduledPrin + actualExtra;
        if (principalPaid > bal) {
          principalPaid = bal;
          actualExtra = Math.max(0, principalPaid - scheduledPrin);
        }
        var totalPay = interest + principalPaid;
        bal = Math.max(0, bal - principalPaid);
        cumInt += interest;
        rows.push({
          period: p,
          date: formatISODate(addPeriodDate(startDate, frequency, p)),
          payment: round2(totalPay),
          principalPaid: round2(principalPaid),
          interestPaid: round2(interest),
          extraPaid: round2(actualExtra),
          balance: round2(bal),
          cumulativeInterest: round2(cumInt)
        });
      }
      return { rows: rows, totalInterest: cumInt, actualPeriods: rows.length };
    }

    var baseline = runSim(0);
    var actual = extraPayment > 0 ? runSim(extraPayment) : baseline;
    var lastRow = actual.rows[actual.rows.length - 1];
    var totalPaid = principal + actual.totalInterest;

    return {
      principal: round2(principal),
      annualRate: annualRate,
      frequency: frequency,
      periodsPerYear: ppy,
      termPeriods: totalPeriods,
      basePayment: round2(basePayment),
      emi: round2(basePayment + extraPayment),
      extraPayment: round2(extraPayment),
      totalInterest: round2(actual.totalInterest),
      baselineInterest: round2(baseline.totalInterest),
      interestSaved: round2(Math.max(0, baseline.totalInterest - actual.totalInterest)),
      periodsSaved: Math.max(0, baseline.actualPeriods - actual.actualPeriods),
      actualPeriods: actual.actualPeriods,
      totalPaid: round2(totalPaid),
      payoffDate: lastRow ? lastRow.date : formatISODate(startDate),
      schedule: actual.rows
    };
  }

  function round2(n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  /* ------------------------------------------------------------------ */
  /* ENGINE 2: NPV / IRR / XIRR / MIRR / Payback Cashflow Studio        */
  /* ------------------------------------------------------------------ */

  function computeCashflowMetrics(opts) {
    opts = opts || {};
    var mode = opts.mode === 'dated' ? 'dated' : 'periodic';
    var rate = Number(opts.discountRate != null && opts.discountRate !== '' ? opts.discountRate : 10) / 100;
    var finRate = (opts.financeRate != null && opts.financeRate !== '') ? Number(opts.financeRate) / 100 : rate;
    var reinvRate = (opts.reinvestRate != null && opts.reinvestRate !== '') ? Number(opts.reinvestRate) / 100 : rate;
    if (!isFinite(rate) || rate <= -1) return { error: 'Discount rate must be greater than -100%.' };
    if (!isFinite(finRate) || finRate <= -1) return { error: 'Finance rate must be greater than -100%.' };
    if (!isFinite(reinvRate) || reinvRate <= -1) return { error: 'Reinvestment rate must be greater than -100%.' };
    var raw = Array.isArray(opts.cashflows) ? opts.cashflows : [];
    if (raw.length < 2) return { error: 'Provide at least 2 cashflows.' };

    var items = [];
    if (mode === 'dated') {
      for (var i = 0; i < raw.length; i++) {
        var d = parseDateFlexible(raw[i].date);
        var amt = parseCleanNumber(raw[i].amount);
        if (!d || !isFinite(amt)) return { error: 'Invalid date or amount at row ' + (i + 1) + '.' };
        items.push({ t: 0, date: d, dateStr: formatISODate(d), amount: amt });
      }
      items.sort(function (a, b) { return a.date.getTime() - b.date.getTime(); });
      var d0 = items[0].date.getTime();
      for (var j = 0; j < items.length; j++) {
        items[j].t = (items[j].date.getTime() - d0) / (365 * 86400000);
      }
    } else {
      for (var k = 0; k < raw.length; k++) {
        var v = typeof raw[k] === 'object' ? parseCleanNumber(raw[k].amount) : parseCleanNumber(raw[k]);
        if (!isFinite(v)) return { error: 'Invalid cashflow amount at period ' + k + '.' };
        items.push({ t: k, dateStr: 'T' + k, amount: v });
      }
    }

    function npvAt(r) {
      var sum = 0;
      for (var ii = 0; ii < items.length; ii++) {
        sum += items[ii].amount / Math.pow(1 + r, items[ii].t);
      }
      return sum;
    }

    function npvDerivAt(r) {
      var sum = 0;
      for (var ii = 0; ii < items.length; ii++) {
        var t = items[ii].t;
        if (t === 0) continue;
        sum += -t * items[ii].amount / Math.pow(1 + r, t + 1);
      }
      return sum;
    }

    var npv = npvAt(rate);
    var hasPos = items.some(function (x) { return x.amount > 0; });
    var hasNeg = items.some(function (x) { return x.amount < 0; });
    var irr = null;
    var irrNote = '';

    if (hasPos && hasNeg) {
      // Attempt Newton-Raphson first
      var guess = 0.1;
      for (var iter = 0; iter < 100; iter++) {
        if (guess <= -0.9999 || !isFinite(guess)) break;
        var f = npvAt(guess);
        var df = npvDerivAt(guess);
        if (Math.abs(f) < 1e-10) {
          irr = guess;
          break;
        }
        if (Math.abs(df) < 1e-14) break;
        var next = guess - f / df;
        if (next <= -0.9999 || next > 100 || !isFinite(next)) break;
        if (Math.abs(next - guess) < 1e-10) {
          irr = next;
          break;
        }
        guess = next;
      }
      // Bisection fallback with sign-change bracket scan
      if (irr === null || !isFinite(irr) || Math.abs(npvAt(irr)) > 1e-5) {
        irr = null;
        var grid = [-0.99, -0.9, -0.75, -0.5, -0.25, -0.1, 0, 0.05, 0.1, 0.2, 0.35, 0.5, 0.75, 1, 2, 5, 10, 25];
        for (var g = 0; g < grid.length - 1; g++) {
          var a = grid[g], b = grid[g + 1];
          var fa = npvAt(a), fb = npvAt(b);
          if (!isFinite(fa) || !isFinite(fb)) continue;
          if (Math.abs(fa) < 1e-10) { irr = a; break; }
          if (fa * fb < 0) {
            var lo = a, hi = b, flo = fa;
            for (var bi = 0; bi < 120; bi++) {
              var mid = (lo + hi) / 2;
              var fmid = npvAt(mid);
              if (Math.abs(fmid) < 1e-10 || (hi - lo) < 1e-11) {
                irr = mid;
                break;
              }
              if (flo * fmid < 0) {
                hi = mid;
              } else {
                lo = mid;
                flo = fmid;
              }
            }
            if (irr !== null) break;
          }
        }
        if (irr === null) irrNote = 'No real root found in [-99%, 2500%].';
      }
    } else {
      irrNote = 'IRR requires at least one positive and one negative cashflow.';
    }

    // MIRR
    var maxT = items[items.length - 1].t;
    var pvNeg = 0, fvPos = 0, pvPos = 0, totalIn = 0, totalOut = 0;
    for (var m = 0; m < items.length; m++) {
      var amt2 = items[m].amount;
      var t2 = items[m].t;
      if (amt2 >= 0) {
        totalIn += amt2;
        pvPos += amt2 / Math.pow(1 + rate, t2);
        fvPos += amt2 * Math.pow(1 + reinvRate, maxT - t2);
      } else {
        totalOut += amt2;
        pvNeg += amt2 / Math.pow(1 + finRate, t2);
      }
    }
    var mirr = (maxT > 0 && pvNeg < 0 && fvPos > 0)
      ? Math.pow(fvPos / -pvNeg, 1 / maxT) - 1
      : null;

    var profitabilityIndex = pvNeg < 0 ? (pvPos / -pvNeg) : null;

    // Payback & Discounted Payback
    var cum = 0, dcum = 0, payback = null, discPayback = null;
    for (var p = 0; p < items.length; p++) {
      var prevCum = cum;
      var prevDCum = dcum;
      var curAmt = items[p].amount;
      var curDisc = curAmt / Math.pow(1 + rate, items[p].t);
      cum += curAmt;
      dcum += curDisc;
      if (payback === null && p > 0 && prevCum < 0 && cum >= 0 && curAmt > 0) {
        var dt = items[p].t - items[p - 1].t;
        payback = items[p - 1].t + ((-prevCum) / curAmt) * dt;
      }
      if (discPayback === null && p > 0 && prevDCum < 0 && dcum >= 0 && curDisc > 0) {
        var ddt = items[p].t - items[p - 1].t;
        discPayback = items[p - 1].t + ((-prevDCum) / curDisc) * ddt;
      }
    }

    return {
      mode: mode,
      discountRate: rate * 100,
      npv: npv,
      irr: irr != null ? irr * 100 : null,
      irrLabel: mode === 'dated' ? 'XIRR' : 'IRR',
      irrNote: irrNote,
      mirr: mirr != null ? mirr * 100 : null,
      paybackPeriod: payback,
      discountedPayback: discPayback,
      profitabilityIndex: profitabilityIndex,
      totalInflow: totalIn,
      totalOutflow: totalOut,
      netCashflow: totalIn + totalOut,
      series: items.map(function (it) {
        return {
          label: it.dateStr,
          t: it.t,
          amount: it.amount,
          discounted: it.amount / Math.pow(1 + rate, it.t)
        };
      })
    };
  }

  /* ------------------------------------------------------------------ */
  /* ENGINE 3: Matrix Operations Lab                                    */
  /* ------------------------------------------------------------------ */

  function parseMatrixInput(input) {
    if (Array.isArray(input)) {
      if (!input.length) return null;
      if (Array.isArray(input[0])) {
        var cols = input[0].length;
        var out = [];
        for (var r = 0; r < input.length; r++) {
          if (!Array.isArray(input[r]) || input[r].length !== cols) return null;
          var parsedRow = input[r].map(function (x) { return Number(x); });
          if (parsedRow.some(function (v) { return !isFinite(v); })) return null;
          out.push(parsedRow);
        }
        return out;
      }
      var colVec = input.map(function (x) { return Number(x); });
      if (colVec.some(function (v) { return !isFinite(v); })) return null;
      return colVec.map(function (v) { return [v]; });
    }
    var lines = String(input == null ? '' : input)
      .split(/[\r\n;]+/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
    if (!lines.length) return null;
    var mat = [];
    var expected = -1;
    for (var i = 0; i < lines.length; i++) {
      var parts = lines[i].split(/[,\t\s]+/).filter(Boolean);
      var row = parts.map(parseCleanNumber);
      if (row.some(function (v) { return !isFinite(v); })) return null;
      if (expected === -1) expected = row.length;
      else if (row.length !== expected) return null;
      mat.push(row);
    }
    return mat;
  }

  function cloneMat(A) {
    return A.map(function (r) { return r.slice(); });
  }

  function matTranspose(A) {
    var m = A.length, n = A[0].length;
    var T = [];
    for (var c = 0; c < n; c++) {
      var row = new Array(m);
      for (var r = 0; r < m; r++) row[r] = A[r][c];
      T.push(row);
    }
    return T;
  }

  function matMultiply(A, B) {
    var m = A.length, k = A[0].length, n = B[0].length;
    if (k !== B.length) return { error: 'Incompatible dimensions: A is ' + m + '×' + k + ', B is ' + B.length + '×' + n + '.' };
    var C = [];
    for (var i = 0; i < m; i++) {
      var row = new Array(n).fill(0);
      for (var j = 0; j < n; j++) {
        var sum = 0;
        for (var p = 0; p < k; p++) sum += A[i][p] * B[p][j];
        row[j] = Math.abs(sum) < 1e-12 ? 0 : sum;
      }
      C.push(row);
    }
    return C;
  }

  function matDet(A) {
    var n = A.length;
    if (n !== A[0].length) return { error: 'Determinant requires a square matrix.' };
    var M = cloneMat(A);
    var det = 1;
    for (var i = 0; i < n; i++) {
      var pivotRow = i;
      for (var r = i + 1; r < n; r++) {
        if (Math.abs(M[r][i]) > Math.abs(M[pivotRow][i])) pivotRow = r;
      }
      if (Math.abs(M[pivotRow][i]) < 1e-12) return 0;
      if (pivotRow !== i) {
        var tmp = M[i]; M[i] = M[pivotRow]; M[pivotRow] = tmp;
        det = -det;
      }
      det *= M[i][i];
      for (var r2 = i + 1; r2 < n; r2++) {
        var factor = M[r2][i] / M[i][i];
        for (var c = i; c < n; c++) M[r2][c] -= factor * M[i][c];
      }
    }
    return Math.abs(det) < 1e-12 ? 0 : det;
  }

  function matInverse(A) {
    var n = A.length;
    if (n !== A[0].length) return { error: 'Inverse requires a square matrix.' };
    var aug = A.map(function (row, i) {
      var id = new Array(n).fill(0);
      id[i] = 1;
      return row.concat(id);
    });
    for (var i = 0; i < n; i++) {
      var pivotRow = i;
      for (var r = i + 1; r < n; r++) {
        if (Math.abs(aug[r][i]) > Math.abs(aug[pivotRow][i])) pivotRow = r;
      }
      if (Math.abs(aug[pivotRow][i]) < 1e-12) {
        return { error: 'Matrix is singular (determinant ≈ 0) and cannot be inverted.' };
      }
      if (pivotRow !== i) {
        var tmp = aug[i]; aug[i] = aug[pivotRow]; aug[pivotRow] = tmp;
      }
      var piv = aug[i][i];
      for (var c = 0; c < 2 * n; c++) aug[i][c] /= piv;
      for (var r2 = 0; r2 < n; r2++) {
        if (r2 === i) continue;
        var f = aug[r2][i];
        for (var c2 = 0; c2 < 2 * n; c2++) aug[r2][c2] -= f * aug[i][c2];
      }
    }
    return aug.map(function (row) {
      return row.slice(n).map(function (v) { return Math.abs(v) < 1e-12 ? 0 : v; });
    });
  }

  function matRank(A) {
    var m = A.length, n = A[0].length;
    var M = cloneMat(A);
    var rank = 0;
    for (var col = 0; col < n && rank < m; col++) {
      var piv = rank;
      for (var r = rank + 1; r < m; r++) {
        if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
      }
      if (Math.abs(M[piv][col]) < 1e-10) continue;
      var tmp = M[rank]; M[rank] = M[piv]; M[piv] = tmp;
      var pv = M[rank][col];
      for (var c = col; c < n; c++) M[rank][c] /= pv;
      for (var r2 = rank + 1; r2 < m; r2++) {
        var f = M[r2][col];
        for (var c2 = col; c2 < n; c2++) M[r2][c2] -= f * M[rank][c2];
      }
      rank++;
    }
    return rank;
  }

  function matSolve(A, bMat) {
    var n = A.length;
    if (n !== A[0].length) return { error: 'System Ax = b requires a square matrix A.' };
    if (!bMat || bMat.length !== n) return { error: 'Vector b must have ' + n + ' rows.' };
    var aug = A.map(function (row, i) { return row.concat([bMat[i][0]]); });
    for (var i = 0; i < n; i++) {
      var piv = i;
      for (var r = i + 1; r < n; r++) {
        if (Math.abs(aug[r][i]) > Math.abs(aug[piv][i])) piv = r;
      }
      if (Math.abs(aug[piv][i]) < 1e-12) {
        return { error: 'System has no unique solution (singular matrix A).' };
      }
      if (piv !== i) {
        var tmp = aug[i]; aug[i] = aug[piv]; aug[piv] = tmp;
      }
      for (var r2 = i + 1; r2 < n; r2++) {
        var f = aug[r2][i] / aug[i][i];
        for (var c = i; c <= n; c++) aug[r2][c] -= f * aug[i][c];
      }
    }
    var x = new Array(n).fill(0);
    for (var i2 = n - 1; i2 >= 0; i2--) {
      var s = aug[i2][n];
      for (var j = i2 + 1; j < n; j++) s -= aug[i2][j] * x[j];
      x[i2] = s / aug[i2][i2];
      if (Math.abs(x[i2]) < 1e-12) x[i2] = 0;
    }
    var maxResid = 0;
    for (var ri = 0; ri < n; ri++) {
      var sum = 0;
      for (var ci = 0; ci < n; ci++) sum += A[ri][ci] * x[ci];
      maxResid = Math.max(maxResid, Math.abs(sum - bMat[ri][0]));
    }
    return {
      matrix: x.map(function (v) { return [v]; }),
      residualInf: maxResid
    };
  }

  function matrixOp(op, rawA, rawB) {
    var A = parseMatrixInput(rawA);
    if (!A) return { error: 'Invalid Matrix A format (check row lengths and numbers).' };
    var B = rawB != null && String(rawB).trim() !== '' ? parseMatrixInput(rawB) : null;
    if (op === 'det') {
      var d = matDet(A);
      return typeof d === 'object' ? d : { op: 'det', scalar: d, label: 'Determinant' };
    }
    if (op === 'trace') {
      if (A.length !== A[0].length) return { error: 'Trace requires a square matrix.' };
      var tr = 0;
      for (var i = 0; i < A.length; i++) tr += A[i][i];
      return { op: 'trace', scalar: tr, label: 'Trace' };
    }
    if (op === 'rank') {
      return { op: 'rank', scalar: matRank(A), label: 'Rank' };
    }
    if (op === 'transpose') {
      return { op: 'transpose', matrix: matTranspose(A), label: 'Transpose (Aᵀ)' };
    }
    if (op === 'inv') {
      var inv = matInverse(A);
      return inv.error ? inv : { op: 'inv', matrix: inv, label: 'Inverse (A⁻¹)' };
    }
    if (op === 'mul') {
      if (!B) return { error: 'Matrix B is required for multiplication.' };
      var prod = matMultiply(A, B);
      return prod.error ? prod : { op: 'mul', matrix: prod, label: 'Product (A × B)' };
    }
    if (op === 'add' || op === 'sub') {
      if (!B) return { error: 'Matrix B is required.' };
      if (A.length !== B.length || A[0].length !== B[0].length) return { error: 'Matrices must have identical dimensions.' };
      var sign = op === 'add' ? 1 : -1;
      var res = A.map(function (r, ri) { return r.map(function (v, ci) { return v + sign * B[ri][ci]; }); });
      return { op: op, matrix: res, label: op === 'add' ? 'Sum (A + B)' : 'Difference (A − B)' };
    }
    if (op === 'solve') {
      if (!B) return { error: 'Vector b is required in Matrix B field.' };
      var sol = matSolve(A, B);
      return sol.error ? sol : { op: 'solve', matrix: sol.matrix, residualInf: sol.residualInf, label: 'Solution (x = A⁻¹b)' };
    }
    return { error: 'Unknown matrix operation: ' + op };
  }

  /* ------------------------------------------------------------------ */
  /* ENGINE 4: Unit-Aware Engineering & Scientific Converter (11 cats)  */
  /* ------------------------------------------------------------------ */

  var UNIT_DEFS = {
    length: {
      label: 'Length', base: 'm',
      units: { m: 1, km: 1000, cm: 0.01, mm: 0.001, um: 1e-6, nm: 1e-9, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254, nmi: 1852 }
    },
    mass: {
      label: 'Mass', base: 'kg',
      units: { kg: 1, g: 0.001, mg: 1e-6, ug: 1e-9, t: 1000, lb: 0.45359237, oz: 0.028349523125, st: 6.35029318, ct: 0.0002 }
    },
    temperature: {
      label: 'Temperature', base: 'K', affine: true,
      units: { C: 1, F: 1, K: 1, R: 1 }
    },
    pressure: {
      label: 'Pressure', base: 'Pa',
      units: { Pa: 1, kPa: 1000, MPa: 1e6, bar: 1e5, mbar: 100, psi: 6894.757293168, atm: 101325, torr: 133.322368421, mmHg: 133.322387415, inHg: 3386.389 }
    },
    energy: {
      label: 'Energy', base: 'J',
      units: { J: 1, kJ: 1000, MJ: 1e6, cal: 4.184, kcal: 4184, Wh: 3600, kWh: 3.6e6, BTU: 1055.05585262, eV: 1.602176634e-19, ft_lb: 1.35581794833 }
    },
    power: {
      label: 'Power', base: 'W',
      units: { W: 1, kW: 1000, MW: 1e6, hp: 745.699871582, BTU_h: 0.29307107, kcal_h: 1.162222222, ft_lb_s: 1.35581794833 }
    },
    velocity: {
      label: 'Velocity', base: 'm/s',
      units: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, 'ft/s': 0.3048, knot: 0.514444444, mach: 340.29 }
    },
    area: {
      label: 'Area', base: 'm2',
      units: { m2: 1, km2: 1e6, cm2: 1e-4, mm2: 1e-6, ha: 1e4, acre: 4046.8564224, ft2: 0.09290304, in2: 0.00064516, yd2: 0.83612736, mi2: 2589988.110336 }
    },
    volume: {
      label: 'Volume', base: 'L',
      units: { L: 1, mL: 0.001, m3: 1000, cm3: 0.001, gal_US: 3.785411784, qt_US: 0.946352946, pt_US: 0.473176473, cup_US: 0.2365882365, fl_oz_US: 0.0295735295625, gal_UK: 4.54609, bbl: 158.987294928 }
    },
    data: {
      label: 'Data / Storage', base: 'B',
      units: { B: 1, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, PB: 1e15, KiB: 1024, MiB: 1048576, GiB: 1073741824, TiB: 1099511627776, bit: 0.125, Kbit: 125, Mbit: 125000, Gbit: 125000000 }
    },
    angle: {
      label: 'Angle', base: 'rad',
      units: { rad: 1, deg: Math.PI / 180, grad: Math.PI / 200, arcmin: Math.PI / 10800, arcsec: Math.PI / 648000, rev: Math.PI * 2 }
    }
  };

  function tempToKelvin(val, unit) {
    if (unit === 'K') return val;
    if (unit === 'C') return val + 273.15;
    if (unit === 'F') return (val - 32) * (5 / 9) + 273.15;
    if (unit === 'R') return val * (5 / 9);
    return NaN;
  }

  function kelvinToTemp(k, unit) {
    if (unit === 'K') return k;
    if (unit === 'C') return k - 273.15;
    if (unit === 'F') return (k - 273.15) * (9 / 5) + 32;
    if (unit === 'R') return k * (9 / 5);
    return NaN;
  }

  function convertUnit(value, fromUnit, toUnit, category) {
    var v = parseCleanNumber(value);
    if (!isFinite(v)) return { error: 'Invalid numeric value.' };
    var cat = category && UNIT_DEFS[category] ? category : null;
    if (!cat) {
      var cats = Object.keys(UNIT_DEFS);
      for (var i = 0; i < cats.length; i++) {
        if (UNIT_DEFS[cats[i]].units[fromUnit] && UNIT_DEFS[cats[i]].units[toUnit]) {
          cat = cats[i];
          break;
        }
      }
    }
    if (!cat) return { error: 'Units not found in the same category.' };
    var def = UNIT_DEFS[cat];
    if (!(fromUnit in def.units) || !(toUnit in def.units)) {
      return { error: 'Unknown unit for category "' + cat + '".' };
    }
    var result;
    if (def.affine) {
      result = kelvinToTemp(tempToKelvin(v, fromUnit), toUnit);
    } else {
      result = v * def.units[fromUnit] / def.units[toUnit];
    }
    return {
      value: v,
      fromUnit: fromUnit,
      toUnit: toUnit,
      category: cat,
      result: result,
      formatted: fmtCompact(result)
    };
  }

  /* ------------------------------------------------------------------ */
  /* ENGINE 5: Statistical Outlier & Anomaly Detector                   */
  /* ------------------------------------------------------------------ */

  function quantile(sorted, p) {
    if (!sorted.length) return NaN;
    var pos = (sorted.length - 1) * p;
    var base = Math.floor(pos);
    var rest = pos - base;
    if (sorted[base + 1] !== undefined) {
      return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
    }
    return sorted[base];
  }

  function detectOutliers(values, opts) {
    opts = opts || {};
    var zRaw = Number(opts.zThreshold);
    var zThreshold = Math.max(0.5, (opts.zThreshold != null && opts.zThreshold !== '' && isFinite(zRaw)) ? zRaw : 2.5);
    var iqrRaw = Number(opts.iqrMultiplier);
    var iqrMult = Math.max(0.5, (opts.iqrMultiplier != null && opts.iqrMultiplier !== '' && isFinite(iqrRaw)) ? iqrRaw : 1.5);
    var useSample = opts.useSampleStd !== false;

    var parsed = [];
    var nums = [];
    for (var i = 0; i < values.length; i++) {
      var n = parseCleanNumber(values[i]);
      parsed.push({ index: i, raw: values[i], value: n });
      if (isFinite(n)) nums.push(n);
    }
    if (nums.length < 3) return { error: 'Need at least 3 valid numeric values for outlier detection.' };

    var sorted = nums.slice().sort(function (a, b) { return a - b; });
    var count = nums.length;
    var sum = nums.reduce(function (a, b) { return a + b; }, 0);
    var mean = sum / count;
    var denom = useSample && count > 1 ? count - 1 : count;
    var variance = nums.reduce(function (a, b) { return a + (b - mean) * (b - mean); }, 0) / denom;
    var stdDev = Math.sqrt(variance);
    var q1 = quantile(sorted, 0.25);
    var median = quantile(sorted, 0.5);
    var q3 = quantile(sorted, 0.75);
    var iqr = q3 - q1;
    var lowerFence = q1 - iqrMult * iqr;
    var upperFence = q3 + iqrMult * iqr;

    var outlierCount = 0;
    var items = parsed.map(function (p) {
      if (!isFinite(p.value)) {
        return { index: p.index, value: null, zScore: null, isIqrOutlier: false, isZOutlier: false, flag: 'NON_NUMERIC', reason: 'Non-numeric' };
      }
      var z = stdDev > 0 ? (p.value - mean) / stdDev : 0;
      var iqrOut = iqr > 0 && (p.value < lowerFence || p.value > upperFence);
      var zOut = Math.abs(z) > zThreshold;
      var flag = 'OK';
      var reasons = [];
      if (iqrOut) reasons.push('IQR');
      if (zOut) reasons.push('Z');
      if (reasons.length) {
        outlierCount++;
        flag = 'OUTLIER (' + reasons.join('+') + ')';
      }
      return {
        index: p.index,
        value: p.value,
        zScore: z,
        isIqrOutlier: iqrOut,
        isZOutlier: zOut,
        flag: flag,
        reason: reasons.join('+') || 'Normal'
      };
    });

    return {
      count: count,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      mean: mean,
      median: median,
      q1: q1,
      q3: q3,
      iqr: iqr,
      stdDev: stdDev,
      lowerFence: lowerFence,
      upperFence: upperFence,
      zThreshold: zThreshold,
      iqrMultiplier: iqrMult,
      outlierCount: outlierCount,
      items: items
    };
  }

  /* ------------------------------------------------------------------ */
  /* 15 Small Atomic Column Transforms                                  */
  /* ------------------------------------------------------------------ */

  var TRANSFORMS = [
    { id: 'running_total', name: '1. Running Total (Cumulative Sum)', mode: 'col' },
    { id: 'pct_of_total', name: '2. Percent of Column Total (%)', mode: 'col' },
    { id: 'row_delta', name: '3. Row-to-Row Delta (Change)', mode: 'col' },
    { id: 'row_pct_growth', name: '4. Row-to-Row % Growth', mode: 'col' },
    { id: 'z_score', name: '5. Z-Score Standardization', mode: 'col' },
    { id: 'min_max', name: '6. Min-Max Normalize [0, 1]', mode: 'col' },
    { id: 'dense_rank', name: '7. Dense Rank (1..N)', mode: 'col' },
    { id: 'percentile_rank', name: '8. Percentile Rank (0–100%)', mode: 'col' },
    { id: 'equal_width_bins', name: '9. Equal-Width Bin / Bucket Labels', mode: 'col' },
    { id: 'clean_currency', name: '10. Clean Currency / Number Parser', mode: 'col' },
    { id: 'round_sigfigs', name: '11. Round / Significant Figures', mode: 'col' },
    { id: 'fiscal_quarter', name: '12. Fiscal Quarter Extractor (Q1–Q4 FY)', mode: 'col' },
    { id: 'date_diff_days', name: '13. Date Diff in Days', mode: 'col' },
    { id: 'dedupe_rows', name: '14. Deduplicate Rows by Key Column', mode: 'table' },
    { id: 'transpose_range', name: '15. Transpose Table Range', mode: 'table' }
  ];

  function runColumnTransform(transformId, data, opts) {
    opts = opts || {};
    var arr = Array.isArray(data) ? data : [];
    if (!arr.length) return { error: 'Input data is empty.' };

    // Table-level transforms
    if (transformId === 'dedupe_rows') {
      var keyCol = Math.max(0, opts.keyCol | 0);
      var keep = opts.keep === 'last' ? 'last' : 'first';
      var rows2D = Array.isArray(arr[0]) ? arr : arr.map(function (v) { return [v]; });
      var seen = new Map();
      var order = [];
      for (var i = 0; i < rows2D.length; i++) {
        var kv = String(rows2D[i][keyCol] == null ? '' : rows2D[i][keyCol]).trim().toLowerCase();
        if (!seen.has(kv)) {
          seen.set(kv, rows2D[i]);
          order.push(kv);
        } else if (keep === 'last') {
          seen.set(kv, rows2D[i]);
        }
      }
      var deduped = order.map(function (k) { return seen.get(k); });
      return { id: transformId, isTable: true, rows: deduped, removed: rows2D.length - deduped.length };
    }

    if (transformId === 'transpose_range') {
      var tbl = Array.isArray(arr[0]) ? arr : arr.map(function (v) { return [v]; });
      var maxC = tbl.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
      var T = [];
      for (var c = 0; c < maxC; c++) {
        var nr = [];
        for (var r = 0; r < tbl.length; r++) nr.push(tbl[r][c] == null ? '' : tbl[r][c]);
        T.push(nr);
      }
      return { id: transformId, isTable: true, rows: T };
    }

    // Column-level transforms
    var nums = arr.map(parseCleanNumber);
    var validNums = nums.filter(isFinite);

    if (transformId === 'running_total') {
      var sum = 0;
      var out1 = nums.map(function (n) {
        if (!isFinite(n)) return '';
        sum += n;
        return fmtCompact(sum);
      });
      return { id: transformId, label: 'Running_Total', values: out1 };
    }

    if (transformId === 'pct_of_total') {
      var total = validNums.reduce(function (a, b) { return a + b; }, 0);
      var out2 = nums.map(function (n) {
        if (!isFinite(n) || total === 0) return '';
        return ((n / total) * 100).toFixed(2) + '%';
      });
      return { id: transformId, label: 'Pct_Of_Total', values: out2 };
    }

    if (transformId === 'row_delta') {
      var prev = null;
      var out3 = nums.map(function (n) {
        if (!isFinite(n)) return '';
        var d = prev === null ? 0 : (n - prev);
        prev = n;
        return fmtCompact(d);
      });
      return { id: transformId, label: 'Row_Delta', values: out3 };
    }

    if (transformId === 'row_pct_growth') {
      var prevG = null;
      var out4 = nums.map(function (n) {
        if (!isFinite(n)) return '';
        var res = (prevG === null || prevG === 0) ? '' : (((n - prevG) / Math.abs(prevG)) * 100).toFixed(2) + '%';
        prevG = n;
        return res;
      });
      return { id: transformId, label: 'Pct_Growth', values: out4 };
    }

    if (transformId === 'z_score') {
      if (validNums.length < 2) return { error: 'Need at least 2 numeric values.' };
      var mean = validNums.reduce(function (a, b) { return a + b; }, 0) / validNums.length;
      var sd = Math.sqrt(validNums.reduce(function (a, b) { return a + (b - mean) * (b - mean); }, 0) / (validNums.length - 1));
      var out5 = nums.map(function (n) {
        if (!isFinite(n)) return '';
        return sd === 0 ? '0' : ((n - mean) / sd).toFixed(4);
      });
      return { id: transformId, label: 'Z_Score', values: out5 };
    }

    if (transformId === 'min_max') {
      if (!validNums.length) return { error: 'No numeric values found.' };
      var mn = Math.min.apply(null, validNums);
      var mx = Math.max.apply(null, validNums);
      var span = mx - mn;
      var out6 = nums.map(function (n) {
        if (!isFinite(n)) return '';
        return span === 0 ? '0' : ((n - mn) / span).toFixed(4);
      });
      return { id: transformId, label: 'MinMax_0_1', values: out6 };
    }

    if (transformId === 'dense_rank') {
      if (!validNums.length) return { error: 'No numeric values found.' };
      var desc = opts.order !== 'asc';
      var uniq = Array.from(new Set(validNums)).sort(function (a, b) { return desc ? b - a : a - b; });
      var rankMap = new Map();
      uniq.forEach(function (v, idx) { rankMap.set(v, idx + 1); });
      var out7 = nums.map(function (n) { return isFinite(n) ? String(rankMap.get(n)) : ''; });
      return { id: transformId, label: 'Dense_Rank', values: out7 };
    }

    if (transformId === 'percentile_rank') {
      if (!validNums.length) return { error: 'No numeric values found.' };
      var sorted = validNums.slice().sort(function (a, b) { return a - b; });
      var denom = sorted.length - 1;
      var out8 = nums.map(function (n) {
        if (!isFinite(n)) return '';
        if (denom === 0) return '100.0%';
        var less = 0;
        for (var j = 0; j < sorted.length; j++) if (sorted[j] < n) less++;
        return ((less / denom) * 100).toFixed(1) + '%';
      });
      return { id: transformId, label: 'Percentile_Rank', values: out8 };
    }

    if (transformId === 'equal_width_bins') {
      if (!validNums.length) return { error: 'No numeric values found.' };
      var bins = Math.max(2, Math.min(20, Number(opts.bins || 5) | 0));
      var bMin = Math.min.apply(null, validNums);
      var bMax = Math.max.apply(null, validNums);
      var width = bMax === bMin ? 1 : (bMax - bMin) / bins;
      var out9 = nums.map(function (n) {
        if (!isFinite(n)) return '';
        var idx = Math.min(bins - 1, Math.max(0, Math.floor((n - bMin) / width)));
        var lo = bMin + idx * width;
        var hi = lo + width;
        return '[' + fmtCompact(Number(lo.toFixed(2))) + ' – ' + fmtCompact(Number(hi.toFixed(2))) + (idx === bins - 1 ? ']' : ')');
      });
      return { id: transformId, label: 'Bin_Label', values: out9 };
    }

    if (transformId === 'clean_currency') {
      var out10 = nums.map(function (n) { return isFinite(n) ? fmtCompact(n) : ''; });
      return { id: transformId, label: 'Clean_Number', values: out10 };
    }

    if (transformId === 'round_sigfigs') {
      var modeR = opts.roundMode === 'sigfigs' ? 'sigfigs' : 'decimals';
      var digits = Math.max(0, Math.min(12, Number(opts.digits != null ? opts.digits : 2) | 0));
      var out11 = nums.map(function (n) {
        if (!isFinite(n)) return '';
        if (modeR === 'sigfigs') {
          var sd = Math.max(1, digits);
          return Number(n.toPrecision(sd)).toString();
        }
        return n.toFixed(digits);
      });
      return { id: transformId, label: modeR === 'sigfigs' ? 'SigFigs_' + digits : 'Rounded_' + digits, values: out11 };
    }

    if (transformId === 'fiscal_quarter') {
      var fyStart = Math.max(1, Math.min(12, Number(opts.fyStartMonth || 4) | 0)); // default Apr (Indian FY)
      var out12 = arr.map(function (raw) {
        var d = parseDateFlexible(raw);
        if (!d) return '';
        var m = d.getUTCMonth() + 1;
        var y = d.getUTCFullYear();
        var offset = (m - fyStart + 12) % 12;
        var q = Math.floor(offset / 3) + 1;
        var fyYear = fyStart === 1 ? y : (m >= fyStart ? y + 1 : y);
        return 'Q' + q + ' FY' + String(fyYear).slice(-2);
      });
      return { id: transformId, label: 'Fiscal_Quarter', values: out12 };
    }

    if (transformId === 'date_diff_days') {
      var refMode = opts.refDate ? 'fixed' : 'prev';
      var fixedRef = opts.refDate ? parseDateFlexible(opts.refDate) : null;
      var prevD = null;
      var out13 = arr.map(function (raw) {
        var d = parseDateFlexible(raw);
        if (!d) return '';
        if (refMode === 'fixed' && fixedRef) {
          return String(Math.round((d.getTime() - fixedRef.getTime()) / 86400000));
        }
        if (!prevD) { prevD = d; return '0'; }
        var diff = Math.round((d.getTime() - prevD.getTime()) / 86400000);
        prevD = d;
        return String(diff);
      });
      return { id: transformId, label: 'Diff_Days', values: out13 };
    }

    return { error: 'Unknown transform ID: ' + transformId };
  }

  /* ------------------------------------------------------------------ */
  /* Inline SVG Visualizers                                             */
  /* ------------------------------------------------------------------ */

  function renderCashflowSvg(series) {
    if (!series || !series.length) return '';
    var W = 560, H = 175, padL = 52, padR = 14, padT = 18, padB = 30;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var maxAbs = Math.max.apply(null, series.map(function (s) { return Math.max(Math.abs(s.amount), Math.abs(s.discounted)); }).concat([1]));
    var zeroY = padT + plotH / 2;
    var barSlot = plotW / series.length;
    var barW = Math.max(6, Math.min(28, barSlot * 0.55));

    var bars = series.map(function (s, idx) {
      var cx = padL + idx * barSlot + barSlot / 2;
      var h = (Math.abs(s.amount) / maxAbs) * (plotH / 2 - 4);
      var y = s.amount >= 0 ? zeroY - h : zeroY;
      var fill = s.amount >= 0 ? '#16a34a' : '#dc2626';
      var dh = (Math.abs(s.discounted) / maxAbs) * (plotH / 2 - 4);
      var dy = s.discounted >= 0 ? zeroY - dh : zeroY;
      var step = Math.ceil(series.length / 10);
      var label = (idx % step === 0 || idx === series.length - 1)
        ? '<text x="' + cx.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="9.5" fill="#475569">' + esc(s.label.slice(0, 7)) + '</text>'
        : '';
      return '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(1.5, h).toFixed(1) + '" rx="2" fill="' + fill + '" opacity="0.85">' +
        '<title>' + esc(s.label) + ': ' + esc(fmtNum(s.amount, 2)) + ' (PV: ' + esc(fmtNum(s.discounted, 2)) + ')</title></rect>' +
        '<circle cx="' + cx.toFixed(1) + '" cy="' + (s.discounted >= 0 ? dy : dy + dh).toFixed(1) + '" r="3" fill="#0f172a" stroke="#fff" stroke-width="1"/>' +
        label;
    }).join('');

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">' +
      '<line x1="' + padL + '" y1="' + zeroY.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + zeroY.toFixed(1) + '" stroke="#64748b" stroke-width="1"/>' +
      '<text x="' + (padL - 6) + '" y="' + (padT + 8) + '" text-anchor="end" font-size="9.5" fill="#475569">+' + esc(fmtCompact(Number(maxAbs.toPrecision(3)))) + '</text>' +
      '<text x="' + (padL - 6) + '" y="' + (zeroY + 3).toFixed(1) + '" text-anchor="end" font-size="9.5" fill="#475569">0</text>' +
      '<text x="' + (padL - 6) + '" y="' + (H - padB) + '" text-anchor="end" font-size="9.5" fill="#475569">-' + esc(fmtCompact(Number(maxAbs.toPrecision(3)))) + '</text>' +
      bars +
      '</svg>';
  }

  function renderOutlierSvg(res) {
    if (!res || res.error) return '';
    var W = 560, H = 165, padL = 24, padR = 24, boxY = 48, boxH = 38;
    var minV = Math.min(res.min, res.lowerFence);
    var maxV = Math.max(res.max, res.upperFence);
    var span = maxV - minV || 1;
    function sx(v) { return padL + ((v - minV) / span) * (W - padL - padR); }

    var xQ1 = sx(res.q1), xMed = sx(res.median), xQ3 = sx(res.q3);
    var xLF = sx(res.lowerFence), xUF = sx(res.upperFence);
    var dots = res.items.filter(function (it) { return it.value != null; }).map(function (it, idx) {
      var x = sx(it.value);
      var y = boxY + boxH + 22 + ((idx * 17) % 30);
      var isOut = it.isIqrOutlier || it.isZOutlier;
      var color = (it.isIqrOutlier && it.isZOutlier) ? '#b91c1c' : it.isIqrOutlier ? '#ea580c' : it.isZOutlier ? '#7c3aed' : '#2563eb';
      return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (isOut ? '4.8' : '3.2') + '" fill="' + color + '" opacity="0.88" stroke="#fff" stroke-width="0.8">' +
        '<title>Row ' + (it.index + 1) + ': ' + esc(fmtCompact(it.value)) + ' (z=' + it.zScore.toFixed(2) + ', ' + esc(it.reason) + ')</title></circle>';
    }).join('');

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">' +
      '<line x1="' + xLF.toFixed(1) + '" y1="' + (boxY + boxH / 2) + '" x2="' + xUF.toFixed(1) + '" y2="' + (boxY + boxH / 2) + '" stroke="#475569" stroke-width="1.5" stroke-dasharray="4 3"/>' +
      '<line x1="' + xLF.toFixed(1) + '" y1="' + (boxY + 6) + '" x2="' + xLF.toFixed(1) + '" y2="' + (boxY + boxH - 6) + '" stroke="#dc2626" stroke-width="1.5"/>' +
      '<line x1="' + xUF.toFixed(1) + '" y1="' + (boxY + 6) + '" x2="' + xUF.toFixed(1) + '" y2="' + (boxY + boxH - 6) + '" stroke="#dc2626" stroke-width="1.5"/>' +
      '<rect x="' + xQ1.toFixed(1) + '" y="' + boxY + '" width="' + Math.max(2, xQ3 - xQ1).toFixed(1) + '" height="' + boxH + '" rx="4" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="1.5"/>' +
      '<line x1="' + xMed.toFixed(1) + '" y1="' + boxY + '" x2="' + xMed.toFixed(1) + '" y2="' + (boxY + boxH) + '" stroke="#1e3a8a" stroke-width="2.5"/>' +
      '<text x="' + xLF.toFixed(1) + '" y="' + (boxY - 6) + '" text-anchor="middle" font-size="9" fill="#b91c1c">LF ' + esc(fmtCompact(Number(res.lowerFence.toFixed(2)))) + '</text>' +
      '<text x="' + xUF.toFixed(1) + '" y="' + (boxY - 6) + '" text-anchor="middle" font-size="9" fill="#b91c1c">UF ' + esc(fmtCompact(Number(res.upperFence.toFixed(2)))) + '</text>' +
      '<text x="' + xMed.toFixed(1) + '" y="' + (boxY + 14) + '" text-anchor="middle" font-size="9" fill="#1e3a8a">Med</text>' +
      dots +
      '<text x="' + padL + '" y="' + (H - 8) + '" font-size="9" fill="#64748b">Blue: normal • Orange: IQR • Purple: Z-score • Red: Both</text>' +
      '</svg>';
  }

  /* ------------------------------------------------------------------ */
  /* UI State, Styles & Modal Rendering                                 */
  /* ------------------------------------------------------------------ */

  var ui = {
    tab: 'amort',
    lastAmort: null,
    lastCf: null,
    lastMatrix: null,
    lastOutlier: null,
    lastTransform: null,
    statusMsg: '',
    statusType: 'info'
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '#' + MODAL_ID + '{position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.58);display:flex;align-items:center;justify-content:center;padding:8px;box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;}',
      '.' + NS + 'dialog{width:min(1040px,100%);height:min(92dvh,860px);max-height:100dvh;background:#fff;color:#0f172a;border-radius:14px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px rgba(15,23,42,.35);}',
      '.' + NS + 'header{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:#0f172a;color:#fff;gap:10px;}',
      '.' + NS + 'title{font-size:15px;font-weight:700;margin:0;}',
      '.' + NS + 'close{min-width:40px;min-height:40px;border:none;border-radius:8px;background:#1e293b;color:#fff;font-size:20px;cursor:pointer;touch-action:manipulation;}',
      '.' + NS + 'tabs{display:flex;gap:6px;padding:8px 12px;background:#f1f5f9;border-bottom:1px solid #e2e8f0;overflow-x:auto;-webkit-overflow-scrolling:touch;}',
      '.' + NS + 'tab{min-height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#334155;font-size:13px;font-weight:600;white-space:nowrap;cursor:pointer;touch-action:manipulation;}',
      '.' + NS + 'tab.active{background:#1d4ed8;color:#fff;border-color:#1d4ed8;}',
      '.' + NS + 'body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:14px 16px;}',
      '.' + NS + 'grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:12px;}',
      '.' + NS + 'field label{display:block;font-size:12px;font-weight:600;color:#475569;margin-bottom:4px;}',
      '.' + NS + 'field input,.' + NS + 'field select,.' + NS + 'field textarea{width:100%;min-height:40px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;font-size:14px;background:#fff;color:#0f172a;}',
      '.' + NS + 'field textarea{min-height:92px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px;}',
      '.' + NS + 'actions{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 14px;}',
      '.' + NS + 'btn{min-height:40px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:13px;font-weight:600;cursor:pointer;touch-action:manipulation;}',
      '.' + NS + 'btn.primary{background:#1d4ed8;color:#fff;border-color:#1d4ed8;}',
      '.' + NS + 'btn.success{background:#15803d;color:#fff;border-color:#15803d;}',
      '.' + NS + 'kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:10px 0;}',
      '.' + NS + 'kpi{padding:10px;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0;}',
      '.' + NS + 'kpi-label{font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.03em;}',
      '.' + NS + 'kpi-val{font-size:16px;font-weight:700;color:#0f172a;margin-top:2px;}',
      '.' + NS + 'tblwrap{overflow:auto;-webkit-overflow-scrolling:touch;max-height:290px;border:1px solid #e2e8f0;border-radius:8px;}',
      '.' + NS + 'tbl{width:100%;border-collapse:collapse;font-size:12.5px;}',
      '.' + NS + 'tbl th,.' + NS + 'tbl td{padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:right;white-space:nowrap;}',
      '.' + NS + 'tbl th{position:sticky;top:0;background:#f1f5f9;color:#334155;font-weight:700;}',
      '.' + NS + 'tbl td:first-child,.' + NS + 'tbl th:first-child{text-align:left;}',
      '.' + NS + 'status{padding:8px 14px;font-size:12.5px;border-top:1px solid #e2e8f0;background:#f8fafc;color:#334155;}',
      '.' + NS + 'status.err{background:#fef2f2;color:#b91c1c;}',
      '.' + NS + 'status.ok{background:#f0fdf4;color:#166534;}',
      '@media (pointer:coarse),(max-width:640px){.' + NS + 'field input,.' + NS + 'field select,.' + NS + 'field textarea{font-size:16px;}.' + NS + 'dialog{height:100dvh;border-radius:0;}}'
    ].join('\n');
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  function setStatus(msg, type) {
    ui.statusMsg = msg || '';
    ui.statusType = type || 'info';
    var el = document.getElementById(NS + 'status');
    if (el) {
      el.textContent = ui.statusMsg;
      el.className = NS + 'status' + (type === 'err' ? ' err' : type === 'ok' ? ' ok' : '');
    }
  }

  function sheetColOptionsHtml() {
    var g = readActiveSheetGrid();
    if (!g.ok) return '<option value="-1">No active sheet (use paste)</option>';
    return g.headers.map(function (h, idx) {
      return '<option value="' + idx + '">Col ' + (idx + 1) + ': ' + esc(h || '(blank)') + '</option>';
    }).join('');
  }

  function readColumnFromSheetOrPaste(colIdx, pasteText) {
    if (pasteText && pasteText.trim()) {
      return pasteText.split(/[\r\n,;\t]+/).map(function (s) { return s.trim(); }).filter(function (s) { return s !== ''; });
    }
    var g = readActiveSheetGrid();
    if (!g.ok) return [];
    var idx = Math.max(0, colIdx | 0);
    return g.rows.map(function (r) { return r[idx] == null ? '' : r[idx]; });
  }

  function renderTabBody(tab) {
    if (tab === 'amort') {
      return [
        '<div class="' + NS + 'grid">',
        '  <div class="' + NS + 'field"><label>Principal</label><input id="' + NS + 'am_p" type="number" value="2500000" min="1" step="any"></div>',
        '  <div class="' + NS + 'field"><label>Annual Rate (%)</label><input id="' + NS + 'am_r" type="number" value="8.5" min="0" step="0.05"></div>',
        '  <div class="' + NS + 'field"><label>Term</label><input id="' + NS + 'am_t" type="number" value="20" min="1" step="1"></div>',
        '  <div class="' + NS + 'field"><label>Term Unit</label><select id="' + NS + 'am_u"><option value="years">Years</option><option value="months">Months</option></select></div>',
        '  <div class="' + NS + 'field"><label>Extra Payment / Period</label><input id="' + NS + 'am_e" type="number" value="0" min="0" step="any"></div>',
        '  <div class="' + NS + 'field"><label>Frequency</label><select id="' + NS + 'am_f"><option value="monthly">Monthly</option><option value="biweekly">Biweekly</option><option value="quarterly">Quarterly</option><option value="annual">Annual</option></select></div>',
        '  <div class="' + NS + 'field"><label>Start Date</label><input id="' + NS + 'am_d" type="date" value="' + formatISODate(new Date()) + '"></div>',
        '</div>',
        '<div class="' + NS + 'actions">',
        '  <button class="' + NS + 'btn primary" id="' + NS + 'am_run">Calculate Schedule</button>',
        '  <button class="' + NS + 'btn success" id="' + NS + 'am_sheet">Write to Sheet</button>',
        '  <button class="' + NS + 'btn" id="' + NS + 'am_csv">Export CSV</button>',
        '</div>',
        '<div id="' + NS + 'am_out"></div>'
      ].join('');
    }

    if (tab === 'cashflow') {
      return [
        '<div class="' + NS + 'grid">',
        '  <div class="' + NS + 'field"><label>Mode</label><select id="' + NS + 'cf_mode"><option value="periodic">Periodic (NPV / IRR)</option><option value="dated">Dated (XIRR)</option></select></div>',
        '  <div class="' + NS + 'field"><label>Discount Rate (%)</label><input id="' + NS + 'cf_rate" type="number" value="10" step="0.1"></div>',
        '  <div class="' + NS + 'field"><label>Reinvest Rate (%)</label><input id="' + NS + 'cf_reinv" type="number" value="10" step="0.1"></div>',
        '</div>',
        '<div class="' + NS + 'field" style="margin-bottom:8px;"><label>Cashflows (one per line; dated format: <code>YYYY-MM-DD, amount</code>)</label>',
        '<textarea id="' + NS + 'cf_input">-100000\n28000\n34000\n40000\n45000\n30000</textarea></div>',
        '<div class="' + NS + 'actions">',
        '  <button class="' + NS + 'btn primary" id="' + NS + 'cf_run">Compute Metrics</button>',
        '  <button class="' + NS + 'btn success" id="' + NS + 'cf_sheet">Write to Sheet</button>',
        '  <button class="' + NS + 'btn" id="' + NS + 'cf_csv">Export CSV</button>',
        '</div>',
        '<div id="' + NS + 'cf_out"></div>'
      ].join('');
    }

    if (tab === 'matrix') {
      return [
        '<div class="' + NS + 'grid">',
        '  <div class="' + NS + 'field"><label>Operation</label><select id="' + NS + 'mx_op">',
        '    <option value="det">Determinant</option>',
        '    <option value="inv">Inverse (Gauss-Jordan)</option>',
        '    <option value="transpose">Transpose (Aᵀ)</option>',
        '    <option value="mul">Multiply (A × B)</option>',
        '    <option value="add">Add (A + B)</option>',
        '    <option value="sub">Subtract (A − B)</option>',
        '    <option value="trace">Trace</option>',
        '    <option value="rank">Rank</option>',
        '    <option value="solve">Solve Linear System (Ax = b)</option>',
        '  </select></div>',
        '</div>',
        '<div class="' + NS + 'grid">',
        '  <div class="' + NS + 'field"><label>Matrix A (rows by newline, cols by comma/space)</label><textarea id="' + NS + 'mx_a">2, 1, -1\n-3, -1, 2\n-2, 1, 2</textarea></div>',
        '  <div class="' + NS + 'field"><label>Matrix B / Vector b</label><textarea id="' + NS + 'mx_b">8\n-11\n-3</textarea></div>',
        '</div>',
        '<div class="' + NS + 'actions">',
        '  <button class="' + NS + 'btn primary" id="' + NS + 'mx_run">Compute</button>',
        '  <button class="' + NS + 'btn" id="' + NS + 'mx_pull">Pull A from Sheet</button>',
        '  <button class="' + NS + 'btn success" id="' + NS + 'mx_sheet">Write Result to Sheet</button>',
        '</div>',
        '<div id="' + NS + 'mx_out"></div>'
      ].join('');
    }

    if (tab === 'units') {
      var catOpts = Object.keys(UNIT_DEFS).map(function (k) {
        return '<option value="' + k + '">' + esc(UNIT_DEFS[k].label) + '</option>';
      }).join('');
      return [
        '<div class="' + NS + 'grid">',
        '  <div class="' + NS + 'field"><label>Category</label><select id="' + NS + 'un_cat">' + catOpts + '</select></div>',
        '  <div class="' + NS + 'field"><label>Value</label><input id="' + NS + 'un_val" type="number" value="1" step="any"></div>',
        '  <div class="' + NS + 'field"><label>From Unit</label><select id="' + NS + 'un_from"></select></div>',
        '  <div class="' + NS + 'field"><label>To Unit</label><select id="' + NS + 'un_to"></select></div>',
        '</div>',
        '<div class="' + NS + 'actions">',
        '  <button class="' + NS + 'btn primary" id="' + NS + 'un_run">Convert</button>',
        '  <button class="' + NS + 'btn" id="' + NS + 'un_swap">Swap Units</button>',
        '  <button class="' + NS + 'btn success" id="' + NS + 'un_batch">Batch Convert Sheet Column</button>',
        '</div>',
        '<div class="' + NS + 'grid"><div class="' + NS + 'field"><label>Active Sheet Column (for batch)</label><select id="' + NS + 'un_col">' + sheetColOptionsHtml() + '</select></div></div>',
        '<div id="' + NS + 'un_out"></div>'
      ].join('');
    }

    if (tab === 'outliers') {
      return [
        '<div class="' + NS + 'grid">',
        '  <div class="' + NS + 'field"><label>Sheet Column</label><select id="' + NS + 'ol_col">' + sheetColOptionsHtml() + '</select></div>',
        '  <div class="' + NS + 'field"><label>IQR Multiplier</label><input id="' + NS + 'ol_iqr" type="number" value="1.5" step="0.1" min="0.5"></div>',
        '  <div class="' + NS + 'field"><label>Z-Score Threshold</label><input id="' + NS + 'ol_z" type="number" value="2.5" step="0.1" min="0.5"></div>',
        '</div>',
        '<div class="' + NS + 'field" style="margin-bottom:8px;"><label>Or Paste Numbers (optional, overrides sheet column)</label>',
        '<textarea id="' + NS + 'ol_paste" placeholder="12, 14, 15, 13, 16, 14, 95, 15, 12, -22"></textarea></div>',
        '<div class="' + NS + 'actions">',
        '  <button class="' + NS + 'btn primary" id="' + NS + 'ol_run">Detect Outliers</button>',
        '  <button class="' + NS + 'btn success" id="' + NS + 'ol_sheet">Write Flags & Z-Scores to Sheet</button>',
        '</div>',
        '<div id="' + NS + 'ol_out"></div>'
      ].join('');
    }

    // Quick Transforms tab (15 atomic transforms)
    var txOpts = TRANSFORMS.map(function (t) {
      return '<option value="' + t.id + '">' + esc(t.name) + '</option>';
    }).join('');
    return [
      '<div class="' + NS + 'grid">',
      '  <div class="' + NS + 'field"><label>Transform (15 atomic)</label><select id="' + NS + 'tx_id">' + txOpts + '</select></div>',
      '  <div class="' + NS + 'field"><label>Source Sheet Column</label><select id="' + NS + 'tx_col">' + sheetColOptionsHtml() + '</select></div>',
      '  <div class="' + NS + 'field"><label>Param (bins / digits / FY start mo / ref date / key col)</label><input id="' + NS + 'tx_param" type="text" placeholder="e.g. 5 or 2 or 2026-01-01"></div>',
      '</div>',
      '<div class="' + NS + 'field" style="margin-bottom:8px;"><label>Or Paste Column / CSV Rows (optional)</label>',
      '<textarea id="' + NS + 'tx_paste" placeholder="₹1,200.50\n$2,500\n€950"></textarea></div>',
      '<div class="' + NS + 'actions">',
      '  <button class="' + NS + 'btn primary" id="' + NS + 'tx_run">Preview Transform</button>',
      '  <button class="' + NS + 'btn success" id="' + NS + 'tx_sheet">Write Result to Sheet</button>',
      '  <button class="' + NS + 'btn" id="' + NS + 'tx_csv">Export CSV</button>',
      '</div>',
      '<div id="' + NS + 'tx_out"></div>'
    ].join('');
  }

  function bindTabEvents(tab) {
    if (tab === 'amort') {
      var runAm = function () {
        var res = buildAmortization({
          principal: document.getElementById(NS + 'am_p').value,
          annualRate: document.getElementById(NS + 'am_r').value,
          term: document.getElementById(NS + 'am_t').value,
          termUnit: document.getElementById(NS + 'am_u').value,
          extraPayment: document.getElementById(NS + 'am_e').value,
          frequency: document.getElementById(NS + 'am_f').value,
          startDate: document.getElementById(NS + 'am_d').value
        });
        var out = document.getElementById(NS + 'am_out');
        if (res.error) { ui.lastAmort = null; out.innerHTML = ''; setStatus(res.error, 'err'); return; }
        ui.lastAmort = res;
        var previewRows = res.schedule.slice(0, 120).map(function (r) {
          return '<tr><td>' + r.period + '</td><td>' + esc(r.date) + '</td><td>' + fmtNum(r.payment) + '</td><td>' + fmtNum(r.principalPaid) + '</td><td>' + fmtNum(r.interestPaid) + '</td><td>' + fmtNum(r.extraPaid) + '</td><td>' + fmtNum(r.balance) + '</td></tr>';
        }).join('');
        out.innerHTML =
          '<div class="' + NS + 'kpis">' +
          '<div class="' + NS + 'kpi"><div class="' + NS + 'kpi-label">Payment / EMI</div><div class="' + NS + 'kpi-val">' + fmtNum(res.emi) + '</div></div>' +
          '<div class="' + NS + 'kpi"><div class="' + NS + 'kpi-label">Total Interest</div><div class="' + NS + 'kpi-val">' + fmtNum(res.totalInterest) + '</div></div>' +
          '<div class="' + NS + 'kpi"><div class="' + NS + 'kpi-label">Interest Saved</div><div class="' + NS + 'kpi-val">' + fmtNum(res.interestSaved) + '</div></div>' +
          '<div class="' + NS + 'kpi"><div class="' + NS + 'kpi-label">Payoff Date</div><div class="' + NS + 'kpi-val">' + esc(res.payoffDate) + '</div></div>' +
          '</div>' +
          '<div class="' + NS + 'tblwrap"><table class="' + NS + 'tbl"><thead><tr><th>#</th><th>Date</th><th>Payment</th><th>Principal</th><th>Interest</th><th>Extra</th><th>Balance</th></tr></thead><tbody>' + previewRows + '</tbody></table></div>';
        setStatus('Computed ' + res.actualPeriods + ' periods (saved ' + res.periodsSaved + ' periods).', 'ok');
      };
      document.getElementById(NS + 'am_run').addEventListener('click', runAm);
      document.getElementById(NS + 'am_sheet').addEventListener('click', function () {
        if (!ui.lastAmort) runAm();
        if (!ui.lastAmort) return;
        var rows = [['Period', 'Date', 'Payment', 'Principal', 'Interest', 'Extra', 'Balance', 'Cumulative_Interest']];
        ui.lastAmort.schedule.forEach(function (r) {
          rows.push([r.period, r.date, r.payment, r.principalPaid, r.interestPaid, r.extraPaid, r.balance, r.cumulativeInterest]);
        });
        var wr = writeGridToSheet(rows, 0, findNextFreeCol());
        setStatus(wr.ok ? 'Wrote ' + rows.length + ' rows to active sheet.' : wr.error, wr.ok ? 'ok' : 'err');
      });
      document.getElementById(NS + 'am_csv').addEventListener('click', function () {
        if (!ui.lastAmort) runAm();
        if (!ui.lastAmort) return;
        var rows = [['Period', 'Date', 'Payment', 'Principal', 'Interest', 'Extra', 'Balance', 'Cumulative_Interest']];
        ui.lastAmort.schedule.forEach(function (r) {
          rows.push([r.period, r.date, r.payment, r.principalPaid, r.interestPaid, r.extraPaid, r.balance, r.cumulativeInterest]);
        });
        downloadCsv('amortization_schedule.csv', rows);
        setStatus('Exported formula-safe amortization CSV.', 'ok');
      });
      runAm();
    } else if (tab === 'cashflow') {
      var runCf = function () {
        var mode = document.getElementById(NS + 'cf_mode').value;
        var lines = document.getElementById(NS + 'cf_input').value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
        var cfs = mode === 'dated'
          ? lines.map(function (l) { var p = l.split(/[,\t]+/); return { date: p[0], amount: p[1] }; })
          : lines.map(function (l) { return parseCleanNumber(l); });
        var res = computeCashflowMetrics({
          mode: mode,
          cashflows: cfs,
          discountRate: document.getElementById(NS + 'cf_rate').value,
          reinvestRate: document.getElementById(NS + 'cf_reinv').value
        });
        var out = document.getElementById(NS + 'cf_out');
        if (res.error) { ui.lastCf = null; out.innerHTML = ''; setStatus(res.error, 'err'); return; }
        ui.lastCf = res;
        out.innerHTML =
          '<div class="' + NS + 'kpis">' +
          '<div class="' + NS + 'kpi"><div class="' + NS + 'kpi-label">NPV</div><div class="' + NS + 'kpi-val">' + fmtNum(res.npv) + '</div></div>' +
          '<div class="' + NS + 'kpi"><div class="' + NS + 'kpi-label">' + esc(res.irrLabel) + '</div><div class="' + NS + 'kpi-val">' + (res.irr != null ? res.irr.toFixed(2) + '%' : 'N/A') + '</div></div>' +
          '<div class="' + NS + 'kpi"><div class="' + NS + 'kpi-label">MIRR</div><div class="' + NS + 'kpi-val">' + (res.mirr != null ? res.mirr.toFixed(2) + '%' : 'N/A') + '</div></div>' +
          '<div class="' + NS + 'kpi"><div class="' + NS + 'kpi-label">Payback</div><div class="' + NS + 'kpi-val">' + (res.paybackPeriod != null ? res.paybackPeriod.toFixed(2) : 'Never') + '</div></div>' +
          '<div class="' + NS + 'kpi"><div class="' + NS + 'kpi-label">Profitability Index</div><div class="' + NS + 'kpi-val">' + (res.profitabilityIndex != null ? res.profitabilityIndex.toFixed(3) : 'N/A') + '</div></div>' +
          '</div>' +
          renderCashflowSvg(res.series);
        setStatus(res.irrNote || 'Cashflow metrics computed successfully.', res.irrNote ? 'info' : 'ok');
      };
      document.getElementById(NS + 'cf_run').addEventListener('click', runCf);
      document.getElementById(NS + 'cf_sheet').addEventListener('click', function () {
        if (!ui.lastCf) runCf();
        if (!ui.lastCf) return;
        var r = ui.lastCf;
        var rows = [
          ['Metric', 'Value'],
          ['NPV', r.npv.toFixed(2)],
          [r.irrLabel + ' (%)', r.irr != null ? r.irr.toFixed(4) : ''],
          ['MIRR (%)', r.mirr != null ? r.mirr.toFixed(4) : ''],
          ['Payback Period', r.paybackPeriod != null ? r.paybackPeriod.toFixed(3) : 'Never'],
          ['Profitability Index', r.profitabilityIndex != null ? r.profitabilityIndex.toFixed(4) : ''],
          ['', ''],
          ['Period/Date', 'Cashflow', 'Present Value']
        ];
        r.series.forEach(function (s) { rows.push([s.label, s.amount, s.discounted.toFixed(2)]); });
        var wr = writeGridToSheet(rows, 0, findNextFreeCol());
        setStatus(wr.ok ? 'Wrote cashflow analysis to active sheet.' : wr.error, wr.ok ? 'ok' : 'err');
      });
      document.getElementById(NS + 'cf_csv').addEventListener('click', function () {
        if (!ui.lastCf) runCf();
        if (!ui.lastCf) return;
        var rows = [['Label', 'Cashflow', 'Present_Value']];
        ui.lastCf.series.forEach(function (s) { rows.push([s.label, s.amount, s.discounted.toFixed(2)]); });
        downloadCsv('cashflow_analysis.csv', rows);
        setStatus('Exported formula-safe cashflow CSV.', 'ok');
      });
      runCf();
    } else if (tab === 'matrix') {
      var runMx = function () {
        var op = document.getElementById(NS + 'mx_op').value;
        var a = document.getElementById(NS + 'mx_a').value;
        var b = document.getElementById(NS + 'mx_b').value;
        var res = matrixOp(op, a, b);
        var out = document.getElementById(NS + 'mx_out');
        if (res.error) { ui.lastMatrix = null; out.innerHTML = ''; setStatus(res.error, 'err'); return; }
        ui.lastMatrix = res;
        if (typeof res.scalar === 'number') {
          out.innerHTML = '<div class="' + NS + 'kpis"><div class="' + NS + 'kpi"><div class="' + NS + 'kpi-label">' + esc(res.label) + '</div><div class="' + NS + 'kpi-val">' + esc(fmtCompact(Number(res.scalar.toPrecision(10)))) + '</div></div></div>';
        } else if (res.matrix) {
          var trs = res.matrix.map(function (row) {
            return '<tr>' + row.map(function (v) { return '<td>' + esc(fmtCompact(Number(v.toPrecision(8)))) + '</td>'; }).join('') + '</tr>';
          }).join('');
          var resid = typeof res.residualInf === 'number' ? '<div style="font-size:12px;color:#475569;margin-top:6px;">Max residual ||Ax − b||∞ = ' + res.residualInf.toExponential(2) + '</div>' : '';
          out.innerHTML = '<div style="font-weight:700;font-size:13px;margin-bottom:6px;">' + esc(res.label) + '</div><div class="' + NS + 'tblwrap"><table class="' + NS + 'tbl"><tbody>' + trs + '</tbody></table></div>' + resid;
        }
        setStatus('Computed ' + res.label + '.', 'ok');
      };
      document.getElementById(NS + 'mx_run').addEventListener('click', runMx);
      document.getElementById(NS + 'mx_pull').addEventListener('click', function () {
        var g = readActiveSheetGrid();
        if (!g.ok) { setStatus(g.error, 'err'); return; }
        var lines = g.raw.map(function (r) { return r.join(', '); }).join('\n');
        document.getElementById(NS + 'mx_a').value = lines;
        setStatus('Pulled active sheet grid into Matrix A.', 'ok');
      });
      document.getElementById(NS + 'mx_sheet').addEventListener('click', function () {
        if (!ui.lastMatrix) runMx();
        if (!ui.lastMatrix) return;
        var rows = ui.lastMatrix.matrix
          ? ui.lastMatrix.matrix.map(function (r) { return r.map(function (v) { return Number(v.toPrecision(10)); }); })
          : [[ui.lastMatrix.label, ui.lastMatrix.scalar]];
        var wr = writeGridToSheet(rows, 0, findNextFreeCol());
        setStatus(wr.ok ? 'Wrote matrix result to active sheet.' : wr.error, wr.ok ? 'ok' : 'err');
      });
      runMx();
    } else if (tab === 'units') {
      var catEl = document.getElementById(NS + 'un_cat');
      var fromEl = document.getElementById(NS + 'un_from');
      var toEl = document.getElementById(NS + 'un_to');
      var fillUnits = function () {
        var units = Object.keys(UNIT_DEFS[catEl.value].units);
        var optsHtml = units.map(function (u) { return '<option value="' + esc(u) + '">' + esc(u) + '</option>'; }).join('');
        fromEl.innerHTML = optsHtml;
        toEl.innerHTML = optsHtml;
        if (units.length > 1) toEl.selectedIndex = 1;
      };
      var runUn = function () {
        var res = convertUnit(document.getElementById(NS + 'un_val').value, fromEl.value, toEl.value, catEl.value);
        var out = document.getElementById(NS + 'un_out');
        if (res.error) { out.innerHTML = ''; setStatus(res.error, 'err'); return; }
        out.innerHTML = '<div class="' + NS + 'kpis"><div class="' + NS + 'kpi"><div class="' + NS + 'kpi-label">Converted Result</div><div class="' + NS + 'kpi-val">' + esc(res.formatted) + ' ' + esc(res.toUnit) + '</div></div></div>';
        setStatus(res.value + ' ' + res.fromUnit + ' = ' + res.formatted + ' ' + res.toUnit, 'ok');
      };
      catEl.addEventListener('change', function () { fillUnits(); runUn(); });
      document.getElementById(NS + 'un_run').addEventListener('click', runUn);
      document.getElementById(NS + 'un_swap').addEventListener('click', function () {
        var t = fromEl.value; fromEl.value = toEl.value; toEl.value = t; runUn();
      });
      document.getElementById(NS + 'un_batch').addEventListener('click', function () {
        var g = readActiveSheetGrid();
        if (!g.ok) { setStatus(g.error, 'err'); return; }
        var col = Math.max(0, document.getElementById(NS + 'un_col').value | 0);
        var outCol = [[(g.headers[col] || 'Value') + '_' + toEl.value]];
        g.rows.forEach(function (r) {
          var conv = convertUnit(r[col], fromEl.value, toEl.value, catEl.value);
          outCol.push([conv.error ? '' : conv.formatted]);
        });
        var wr = writeGridToSheet(outCol, 0, findNextFreeCol());
        setStatus(wr.ok ? 'Batch converted ' + (outCol.length - 1) + ' rows to ' + toEl.value + '.' : wr.error, wr.ok ? 'ok' : 'err');
      });
      fillUnits();
      runUn();
    } else if (tab === 'outliers') {
      var runOl = function () {
        var vals = readColumnFromSheetOrPaste(
          document.getElementById(NS + 'ol_col').value,
          document.getElementById(NS + 'ol_paste').value
        );
        var res = detectOutliers(vals, {
          iqrMultiplier: document.getElementById(NS + 'ol_iqr').value,
          zThreshold: document.getElementById(NS + 'ol_z').value
        });
        var out = document.getElementById(NS + 'ol_out');
        if (res.error) { ui.lastOutlier = null; out.innerHTML = ''; setStatus(res.error, 'err'); return; }
        ui.lastOutlier = res;
        var rowsHtml = res.items.slice(0, 120).map(function (it) {
          return '<tr><td>' + (it.index + 1) + '</td><td>' + (it.value != null ? esc(fmtCompact(it.value)) : '—') + '</td><td>' + (it.zScore != null ? it.zScore.toFixed(3) : '—') + '</td><td>' + esc(it.flag) + '</td></tr>';
        }).join('');
        out.innerHTML =
          '<div class="' + NS + 'kpis">' +
          '<div class="' + NS + 'kpi"><div class="' + NS + 'kpi-label">Mean / Median</div><div class="' + NS + 'kpi-val">' + fmtNum(res.mean) + ' / ' + fmtNum(res.median) + '</div></div>' +
          '<div class="' + NS + 'kpi"><div class="' + NS + 'kpi-label">Q1 / Q3 / IQR</div><div class="' + NS + 'kpi-val">' + fmtNum(res.q1) + ' / ' + fmtNum(res.q3) + ' / ' + fmtNum(res.iqr) + '</div></div>' +
          '<div class="' + NS + 'kpi"><div class="' + NS + 'kpi-label">StdDev</div><div class="' + NS + 'kpi-val">' + fmtNum(res.stdDev) + '</div></div>' +
          '<div class="' + NS + 'kpi"><div class="' + NS + 'kpi-label">Outliers Flagged</div><div class="' + NS + 'kpi-val">' + res.outlierCount + ' / ' + res.count + '</div></div>' +
          '</div>' +
          renderOutlierSvg(res) +
          '<div class="' + NS + 'tblwrap" style="margin-top:10px;"><table class="' + NS + 'tbl"><thead><tr><th>Row</th><th>Value</th><th>Z-Score</th><th>Flag</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>';
        setStatus('Scanned ' + res.count + ' values — ' + res.outlierCount + ' outliers detected.', 'ok');
      };
      document.getElementById(NS + 'ol_run').addEventListener('click', runOl);
      document.getElementById(NS + 'ol_sheet').addEventListener('click', function () {
        if (!ui.lastOutlier) runOl();
        if (!ui.lastOutlier) return;
        var rows = [['Outlier_Flag', 'Z_Score']];
        ui.lastOutlier.items.forEach(function (it) {
          rows.push([it.flag, it.zScore != null ? it.zScore.toFixed(4) : '']);
        });
        var wr = writeGridToSheet(rows, 0, findNextFreeCol());
        setStatus(wr.ok ? 'Wrote Outlier_Flag & Z_Score columns to active sheet.' : wr.error, wr.ok ? 'ok' : 'err');
      });
    } else if (tab === 'transforms') {
      var runTx = function () {
        var tid = document.getElementById(NS + 'tx_id').value;
        var param = document.getElementById(NS + 'tx_param').value.trim();
        var paste = document.getElementById(NS + 'tx_paste').value;
        var meta = TRANSFORMS.find(function (t) { return t.id === tid; });
        var data;
        if (meta && meta.mode === 'table') {
          if (paste.trim()) {
            data = paste.split(/\r?\n/).filter(Boolean).map(function (l) { return l.split(/[,\t]+/); });
          } else {
            var g = readActiveSheetGrid();
            data = g.ok ? g.raw : [];
          }
        } else {
          data = readColumnFromSheetOrPaste(document.getElementById(NS + 'tx_col').value, paste);
        }
        var opts = {
          bins: Number(param) || 5,
          digits: param !== '' && isFinite(Number(param)) ? Number(param) : 2,
          fyStartMonth: Number(param) || 4,
          refDate: /^\d{4}-\d{2}-\d{2}$/.test(param) ? param : '',
          keyCol: Number(param) || 0
        };
        var res = runColumnTransform(tid, data, opts);
        var out = document.getElementById(NS + 'tx_out');
        if (res.error) { ui.lastTransform = null; out.innerHTML = ''; setStatus(res.error, 'err'); return; }
        ui.lastTransform = res;
        if (res.isTable) {
          var trs = res.rows.slice(0, 80).map(function (r) {
            return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
          }).join('');
          out.innerHTML = '<div class="' + NS + 'tblwrap"><table class="' + NS + 'tbl"><tbody>' + trs + '</tbody></table></div>';
          setStatus('Transformed table (' + res.rows.length + ' rows' + (res.removed != null ? ', removed ' + res.removed + ' duplicates' : '') + ').', 'ok');
        } else {
          var trs2 = res.values.slice(0, 120).map(function (v, idx) {
            return '<tr><td>' + (idx + 1) + '</td><td>' + esc(v) + '</td></tr>';
          }).join('');
          out.innerHTML = '<div class="' + NS + 'tblwrap"><table class="' + NS + 'tbl"><thead><tr><th>Row</th><th>' + esc(res.label) + '</th></tr></thead><tbody>' + trs2 + '</tbody></table></div>';
          setStatus('Computed ' + res.label + ' for ' + res.values.length + ' rows.', 'ok');
        }
      };
      document.getElementById(NS + 'tx_run').addEventListener('click', runTx);
      document.getElementById(NS + 'tx_sheet').addEventListener('click', function () {
        if (!ui.lastTransform) runTx();
        if (!ui.lastTransform) return;
        var rows = ui.lastTransform.isTable
          ? ui.lastTransform.rows
          : [[ui.lastTransform.label]].concat(ui.lastTransform.values.map(function (v) { return [v]; }));
        var wr = writeGridToSheet(rows, 0, findNextFreeCol());
        setStatus(wr.ok ? 'Wrote transform result to active sheet.' : wr.error, wr.ok ? 'ok' : 'err');
      });
      document.getElementById(NS + 'tx_csv').addEventListener('click', function () {
        if (!ui.lastTransform) runTx();
        if (!ui.lastTransform) return;
        var rows = ui.lastTransform.isTable
          ? ui.lastTransform.rows
          : [[ui.lastTransform.label]].concat(ui.lastTransform.values.map(function (v) { return [v]; }));
        downloadCsv('column_transform.csv', rows);
        setStatus('Exported formula-safe transform CSV.', 'ok');
      });
    }
  }

  function switchTab(tab) {
    ui.tab = tab;
    var modal = document.getElementById(MODAL_ID);
    if (!modal) return;
    var tabs = modal.querySelectorAll('.' + NS + 'tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle('active', tabs[i].getAttribute('data-tab') === tab);
    }
    var body = document.getElementById(NS + 'body');
    if (body) {
      body.innerHTML = renderTabBody(tab);
      bindTabEvents(tab);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Escape') {
      close();
    }
  }

  function open(initialTab) {
    if (typeof document === 'undefined') return;
    injectStyles();
    var existing = document.getElementById(MODAL_ID);
    if (existing) {
      if (initialTab) switchTab(initialTab);
      return;
    }
    ui.tab = initialTab || ui.tab || 'amort';
    var wrap = document.createElement('div');
    wrap.id = MODAL_ID;
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.innerHTML = [
      '<div class="' + NS + 'dialog">',
      '  <div class="' + NS + 'header">',
      '    <h2 class="' + NS + 'title">Financial &amp; Scientific Calc Lab</h2>',
      '    <button class="' + NS + 'close" id="' + NS + 'close_btn" aria-label="Close">&times;</button>',
      '  </div>',
      '  <div class="' + NS + 'tabs">',
      '    <button class="' + NS + 'tab" data-tab="amort">Amortization</button>',
      '    <button class="' + NS + 'tab" data-tab="cashflow">NPV / IRR / XIRR</button>',
      '    <button class="' + NS + 'tab" data-tab="matrix">Matrix Lab</button>',
      '    <button class="' + NS + 'tab" data-tab="units">Unit Converter</button>',
      '    <button class="' + NS + 'tab" data-tab="outliers">Outliers &amp; Anomaly</button>',
      '    <button class="' + NS + 'tab" data-tab="transforms">Quick Transforms (15)</button>',
      '  </div>',
      '  <div class="' + NS + 'body" id="' + NS + 'body"></div>',
      '  <div class="' + NS + 'status" id="' + NS + 'status">Ready — offline Financial &amp; Scientific Calc Lab.</div>',
      '</div>'
    ].join('');
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    document.getElementById(NS + 'close_btn').addEventListener('click', close);
    var tabs = wrap.querySelectorAll('.' + NS + 'tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        switchTab(this.getAttribute('data-tab'));
      });
    }
    if (!keydownBound) {
      document.addEventListener('keydown', handleKeyDown);
      keydownBound = true;
    }
    switchTab(ui.tab);
  }

  function close() {
    var modal = document.getElementById(MODAL_ID);
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    if (keydownBound) {
      document.removeEventListener('keydown', handleKeyDown);
      keydownBound = false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Public API & Command Registration                                  */
  /* ------------------------------------------------------------------ */

  var apiObj = {
    __loaded: true,
    open: open,
    close: close,
    buildAmortization: buildAmortization,
    computeCashflowMetrics: computeCashflowMetrics,
    matrixOp: matrixOp,
    convertUnit: convertUnit,
    detectOutliers: detectOutliers,
    runColumnTransform: runColumnTransform
  };

  if (typeof window !== 'undefined') {
    window.__sdsR5SheetFinLab = apiObj;
  }

  function registerCommand() {
    if (typeof window !== 'undefined' && window.SDSCmd && typeof window.SDSCmd.register === 'function') {
      window.SDSCmd.register({
        id: 'r5-open-sheet-finlab',
        label: 'Sheet: Financial & Scientific Calc Lab',
        category: 'Wave 5',
        module: 'sheet',
        keywords: 'amortization loan npv irr matrix determinant unit converter outlier anomaly transforms',
        run: function () { open(); }
      });
      return true;
    }
    return false;
  }

  if (!registerCommand() && typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('DOMContentLoaded', registerCommand, { once: true });
  }
})();
