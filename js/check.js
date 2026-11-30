// Antwortprüfung: Normalisierung, Strenge-Stufen, Tippfehler, Unterschiede.
// Reine Logik ohne DOM, damit sie getestet werden kann.

const APOS = /[’‘ʼ`´′]/g;
const SPACES = /[   -​  　\t\r\n]/g;

// Immer gleich werten: Unicode-Form, Apostroph-Varianten, Leerzeichen, Satzschlusszeichen.
export function basic(s) {
  return String(s ?? '')
    .normalize('NFC')
    .replace(APOS, "'")
    .replace(SPACES, ' ')
    .replace(/\s*'\s*/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[\s.!?…]+$/u, '')
    .replace(/^[\s¡¿]+/u, '')
    .trim();
}

const ART_FR = /^(?:de la |de l'|l'|le |la |les |un |une |des |du )/i;
const ART_DE = /^(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer) /i;

export function stripArticle(s, lang) {
  return s.replace(lang === 'fr' ? ART_FR : ART_DE, '');
}

export function stripAccents(s) {
  return s
    .replace(/œ/g, 'oe').replace(/Œ/g, 'OE')
    .replace(/æ/g, 'ae').replace(/Æ/g, 'AE')
    .replace(/ß/g, 'ss')
    .normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
}

function stripPunct(s) {
  return s.replace(/['\-‐-—]/g, '').replace(/[^\p{L}\p{N} ]/gu, ' ');
}

export const DIMS = ['article', 'case', 'accents', 'punct'];

// Alle Teilmengen der Toleranzen, kleinste zuerst.
const SUBSETS = (() => {
  const out = [];
  for (let m = 0; m < 16; m++) out.push(DIMS.filter((_, i) => m & (1 << i)));
  return out.sort((a, b) => a.length - b.length);
})();

export function norm(s, lang, dims) {
  let t = basic(s);
  if (dims.includes('article')) t = stripArticle(t, lang);
  if (dims.includes('case')) t = t.toLowerCase();
  if (dims.includes('accents')) t = stripAccents(t);
  if (dims.includes('punct')) t = stripPunct(t);
  return t.replace(/\s+/g, ' ').trim();
}

// Damerau-Levenshtein (eingeschränkte Variante)
export function distance(a, b) {
  const A = [...a], B = [...b];
  const n = A.length, m = B.length;
  if (Math.abs(n - m) > 2) return 3;
  const d = Array.from({ length: n + 1 }, (_, i) => {
    const row = new Array(m + 1).fill(0); row[0] = i; return row;
  });
  for (let j = 0; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = A[i - 1] === B[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && A[i - 1] === B[j - 2] && A[i - 2] === B[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[n][m];
}

// "(sich) freuen" -> "(sich) freuen", "sich freuen", "freuen"
export function expand(t) {
  const out = [t];
  if (/\(.*\)/.test(t)) {
    out.push(t.replace(/[()]/g, '').replace(/\s+/g, ' ').trim());
    out.push(t.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim());
  }
  return [...new Set(out.filter(Boolean))];
}

// Kleinste Toleranz-Menge, mit der input und target übereinstimmen.
function match(input, target, lang, allowTypo, allowedDims = DIMS) {
  const subsets = SUBSETS.filter((sub) => sub.every((d) => allowedDims.includes(d)));
  for (const sub of subsets) {
    if (norm(input, lang, sub) === norm(target, lang, sub)) return { dims: sub, typo: false };
  }
  if (allowTypo) {
    for (const sub of subsets) {
      const a = norm(input, lang, sub), b = norm(target, lang, sub);
      const letters = norm(target, lang, DIMS).replace(/\s/g, '').length;
      if (letters >= 5 && distance(a, b) === 1) return { dims: sub, typo: true };
    }
  }
  return null;
}

export const LEVELS = ['Locker', 'Mittel', 'Streng'];

export function levelFromCount(c) {
  return c >= 4 ? 2 : c >= 2 ? 1 : 0;
}
// Nach Fehler eine Stufe zurück
export function countAfterError(c) {
  const lvl = levelFromCount(c);
  return lvl === 2 ? 2 : 0;
}

function allowedFor(level, gap) {
  const dims = level === 0 ? [...DIMS] : level === 1 ? ['case', 'punct'] : [];
  if (gap && !dims.includes('article')) dims.push('article');
  return { dims, typo: level <= 1 };
}

const HINTS = {
  article: 'Artikel fehlt oder stimmt nicht',
  case: 'Groß-/Kleinschreibung beachten',
  accents: 'Akzente beachten',
  accentsDe: 'Umlaute beachten',
  punct: 'Satzzeichen beachten',
  typo: 'Kleiner Tippfehler',
};

function hintList(m, lang, gap) {
  const h = [];
  for (const d of m.dims) {
    if (d === 'article' && gap) continue;
    h.push(d === 'accents' && lang === 'de' ? HINTS.accentsDe : HINTS[d]);
  }
  if (m.typo) h.push(HINTS.typo);
  return h;
}

/**
 * Prüft eine Eingabe.
 * targets: mögliche richtige Lösungen (Strings)
 * lang: Sprache der Antwort ('fr' | 'de')
 * level: 0 locker, 1 mittel, 2 streng
 * gap: Lückentext (Artikel nie verlangt)
 * others: [{text, label}] Formen anderer Wörter derselben Sprache
 */
export function checkAnswer({ input, targets, lang, level = 0, gap = false, others = [] }) {
  const cands = targets.flatMap(expand);
  const allowed = allowedFor(level, gap);
  const empty = basic(input) === '';

  let best = null;   // beste erlaubte Übereinstimmung
  let near = null;   // Übereinstimmung, die auf dieser Stufe nicht reicht
  if (!empty) {
    for (const c of cands) {
      const m = match(input, c, lang, allowed.typo, allowed.dims);
      if (m) {
        const score = m.dims.length + (m.typo ? 5 : 0);
        if (!best || score < best.score) best = { ...m, target: c, score };
        continue;
      }
      const nm = match(input, c, lang, true);
      if (nm) {
        const score = nm.dims.length + (nm.typo ? 5 : 0);
        if (!near || score < near.score) near = { ...nm, target: c, score };
      }
    }
  }

  const expected = best ? best.target : closest(input, cands);

  if (best && best.score > 0) {
    // Ist die Eingabe näher an einem anderen Wort aus den Listen?
    for (const o of others) {
      for (const oc of expand(o.text)) {
        const m = match(input, oc, lang, false);
        if (!m) continue;
        const tooClose = best.typo ? m.dims.length <= best.dims.length : m.dims.length < best.dims.length;
        if (tooClose) {
          return {
            ok: false, exact: false, expected,
            hints: [`„${basic(input)}“ ist ein anderes Wort aus deinen Listen${o.label ? ` (${o.label})` : ''}`],
            conflict: o.text,
          };
        }
      }
    }
  }

  if (best) {
    return { ok: true, exact: best.score === 0, expected, hints: hintList(best, lang, gap), typo: best.typo };
  }

  const hints = [];
  if (near && !empty) {
    const missing = hintList(near, lang, gap);
    hints.push(`Fast! Auf Stufe ${LEVELS[level]} zählt das noch nicht: ${missing.join(', ')}`);
  }
  return { ok: false, exact: false, expected, hints };
}

function closest(input, cands) {
  const a = basic(input).toLowerCase();
  let best = cands[0], bd = Infinity;
  for (const c of cands) {
    const d = levenshtein(a, basic(c).toLowerCase());
    if (d < bd) { bd = d; best = c; }
  }
  return best ?? '';
}

function levenshtein(a, b) {
  const A = [...a], B = [...b];
  let prev = Array.from({ length: B.length + 1 }, (_, j) => j);
  for (let i = 1; i <= A.length; i++) {
    const cur = [i];
    for (let j = 1; j <= B.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[B.length];
}

/**
 * Zeichenweiser Vergleich für die farbige Markierung.
 * Liefert Teile für die Eingabe (ok | wrong) und die Lösung (ok | missing).
 */
export function diffParts(input, expected) {
  const A = [...basic(input)], B = [...basic(expected)];
  const n = A.length, m = B.length;
  const eq = (x, y) => x === y;
  const d = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) d[i][0] = i;
  for (let j = 0; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (eq(A[i - 1], B[j - 1]) ? 0 : 1));
  }
  const ua = [], ub = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && eq(A[i - 1], B[j - 1]) && d[i][j] === d[i - 1][j - 1]) {
      ua.push(['ok', A[i - 1]]); ub.push(['ok', B[j - 1]]); i--; j--;
    } else if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + 1) {
      ua.push(['wrong', A[i - 1]]); ub.push(['missing', B[j - 1]]); i--; j--;
    } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) {
      ua.push(['wrong', A[i - 1]]); i--;
    } else {
      ub.push(['missing', B[j - 1]]); j--;
    }
  }
  // Bei völlig anderer Eingabe ist eine Markierung nur Rauschen
  const similar = d[n][m] <= Math.max(2, Math.ceil(Math.max(n, m) * 0.5));
  if (!similar) return { input: [['wrong', A.join('')]], expected: [['ok', B.join('')]], similar };
  return { input: merge(ua.reverse()), expected: merge(ub.reverse()), similar };
}

function merge(parts) {
  const out = [];
  for (const [t, ch] of parts) {
    if (out.length && out[out.length - 1][0] === t) out[out.length - 1][1] += ch;
    else out.push([t, ch]);
  }
  return out;
}
