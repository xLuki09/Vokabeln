// Karteikasten, Strenge-Zähler und Streak. Reine Logik ohne DOM.
import { levelFromCount, countAfterError } from './check.js';

// Tag in Ortszeit als "JJJJ-MM-TT"
export function dayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function parseDay(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // Mittag: robust bei Zeitumstellung
}

export function addDays(key, n) {
  const d = parseDay(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

// Fach 1..5: sofort, 1, 3, 7, 14 Tage
export const INTERVALS = [0, 1, 3, 7, 14];
export const BOX_LABELS = ['sofort', '1 Tag', '3 Tage', '7 Tage', '14 Tage'];

export function newProgress(wordId, today) {
  return { wordId, box: 1, due: today, lastUp: null, right: 0, wrong: 0, lvl: { fr: 0, de: 0 } };
}

/**
 * Wendet eine Antwort an. Gibt einen neuen Fortschritt zurück.
 * checked: geprüfte Eingabe (Eintippen/Lückentext) -> Strenge-Zähler ändert sich
 * lang: Sprache der Antwort
 */
export function applyAnswer(prev, { correct, today, checked = false, lang = null }) {
  const p = structuredCloneSafe(prev);
  if (correct) {
    p.right++;
    if (p.box < 5 && p.lastUp !== today) {
      p.box++;
      p.lastUp = today;
      p.due = addDays(today, INTERVALS[p.box - 1]);
    } else if (p.box === 5 && p.lastUp !== today) {
      p.lastUp = today;
      p.due = addDays(today, INTERVALS[4]);
    }
  } else {
    p.wrong++;
    p.box = 1;
    p.due = today;
  }
  if (checked && lang) {
    const c = p.lvl[lang] ?? 0;
    p.lvl[lang] = correct ? c + 1 : countAfterError(c);
  }
  return p;
}

export function levelOf(p, lang) {
  return levelFromCount(p?.lvl?.[lang] ?? 0);
}

export function isDue(p, today) {
  return !!p && p.due <= today;
}

function structuredCloneSafe(o) {
  return JSON.parse(JSON.stringify(o));
}

// Streak: Ein Tag zählt ab 10 beantworteten Aufgaben.
export const STREAK_MIN = 10;

export function streakInfo(activity, today) {
  // activity: { 'JJJJ-MM-TT': anzahl }
  const ok = (k) => (activity[k] || 0) >= STREAK_MIN;
  const todayCount = activity[today] || 0;
  let current = 0;
  let k = ok(today) ? today : addDays(today, -1);
  while (ok(k)) { current++; k = addDays(k, -1); }

  let best = 0;
  const days = Object.keys(activity).filter(ok).sort();
  let run = 0, last = null;
  for (const d of days) {
    run = last && addDays(last, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    last = d;
  }
  return { current, best: Math.max(best, current), todayCount, todayDone: ok(today) };
}
