import * as db from './db.js';
import { checkAnswer, diffParts, basic, LEVELS } from './check.js';
import { dayKey, applyAnswer, newProgress, levelOf, isDue, streakInfo, STREAK_MIN, addDays, parseDay } from './srs.js';
import { parseImport, markDuplicates, dupKey, normalizeWord } from './importer.js';
import { speak, hasSpeech } from './speech.js';

/* ================= Symbole ================= */
const I = {
  path: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="5" r="2.5"/><circle cx="18" cy="12" r="2.5"/><circle cx="7" cy="19" r="2.5"/><path d="M8.3 6.2 15.8 10.8M15.8 13.2 9.2 17.8"/></svg>',
  practice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="15" rx="3"/><path d="M8 3h10a3 3 0 0 1 3 3v12"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.3" fill="currentColor"/><circle cx="4.5" cy="12" r="1.3" fill="currentColor"/><circle cx="4.5" cy="18" r="1.3" fill="currentColor"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>',
  bolt: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M13.6 2.2 4.8 13.1c-.5.6 0 1.5.8 1.5h5l-1.3 6.6c-.2.9 1 1.4 1.5.7l8.6-10.9c.5-.6 0-1.5-.8-1.5h-4.9l1.4-6.5c.2-.9-.9-1.4-1.5-.8Z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="5" y="10.5" width="14" height="10" rx="3" fill="currentColor" stroke="none"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" fill="currentColor"/><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v4M8 21h8M9.5 18h5"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5H4Z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  down: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  cards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="3" y="7" width="13" height="14" rx="3"/><path d="M8 7V6a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-2"/></svg>',
  keyboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="2.5" y="6" width="19" height="12" rx="3"/><path d="M6.5 10h.01M10 10h.01M13.5 10h.01M17 10h.01M8 14h8"/></svg>',
  gap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 8h5M16 8h5M3 15h18"/><rect x="9.5" y="5" width="5" height="6" rx="1.5" stroke-dasharray="2 2"/></svg>',
  sentence: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v10H9l-5 4V5Z"/><path d="M8 9h8M8 12h5"/></svg>',
};

/* ================= Zustand ================= */
const S = {
  lists: [], words: [], progress: new Map(), activity: {}, path: new Map(),
  tab: 'pfad', listId: null, detailId: null, importState: null,
  prefs: loadPrefs(),
};
let X = null; // laufende Übung

function loadPrefs() {
  try { return { mode: 'type', dir: 'de-fr', count: 20, source: 'due', lists: [], ...JSON.parse(localStorage.getItem('prefs') || '{}') }; }
  catch { return { mode: 'type', dir: 'de-fr', count: 20, source: 'due', lists: [] }; }
}
function savePrefs() { try { localStorage.setItem('prefs', JSON.stringify(S.prefs)); } catch { /* egal */ } }

async function load() {
  const [lists, words, progress, activity, path] = await Promise.all(['lists', 'words', 'progress', 'activity', 'path'].map(db.all));
  S.lists = lists.sort((a, b) => a.id - b.id);
  S.words = words.sort((a, b) => a.id - b.id);
  S.progress = new Map(progress.map((p) => [p.wordId, p]));
  S.activity = Object.fromEntries(activity.map((a) => [a.day, a.count]));
  S.path = new Map(path.map((p) => [p.listId, p]));
  const has = (id) => S.lists.some((l) => l.id === id);
  if (!has(S.listId)) S.listId = has(S.prefs.listId) ? S.prefs.listId : S.lists[0]?.id ?? null;
}

/* ================= Hilfen ================= */
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => dayKey();
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const wordsOf = (listId) => S.words.filter((w) => w.listId === listId);
const listById = (id) => S.lists.find((l) => l.id === id);
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const INPUT_ATTRS = 'autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';

function frDisplay(w) {
  return `${esc(w.fr)}${w.genus ? `<span class="genus">${w.genus}</span>` : ''}`;
}
function speakBtn(text) {
  if (!text || !hasSpeech()) return '';
  return `<button class="speak" data-say="${esc(text)}" aria-label="Vorlesen">${I.speaker}</button>`;
}
function canGap(w) {
  return !!(w.satz_fr && w.luecke && w.satz_de && gapIndex(w) >= 0);
}
function gapIndex(w) {
  const s = w.satz_fr.normalize('NFC'), l = w.luecke.normalize('NFC');
  let i = s.indexOf(l);
  if (i < 0) i = s.toLowerCase().indexOf(l.toLowerCase());
  return i;
}
const canSentence = (w) => !!(w.satz_fr && w.satz_de);

let toastTimer = null;
function toast(msg, action) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button class="btn small" id="toast-act">${esc(action.label)}</button>` : ''}`;
  t.hidden = false;
  if (action) $('#toast-act').onclick = () => { t.hidden = true; action.run(); };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, action ? 12000 : 3800);
}

/* ================= Bottom-Sheet ================= */
function openSheet(html, onMount) {
  const sh = $('#sheet');
  sh.innerHTML = html;
  sh.hidden = false; $('#sheet-backdrop').hidden = false;
  onMount?.(sh);
  const f = sh.querySelector('[autofocus]'); if (f) f.focus();
}
function closeSheet() { $('#sheet').hidden = true; $('#sheet-backdrop').hidden = true; $('#sheet').innerHTML = ''; }

function confirmSheet({ title, text, ok, danger = false }) {
  return new Promise((resolve) => {
    openSheet(`<h2>${esc(title)}</h2><p class="muted">${esc(text)}</p>
      <div class="actions"><button class="btn ${danger ? 'red' : ''} wide" data-r="1">${esc(ok)}</button>
      <button class="btn ghost wide" data-r="0">Abbrechen</button></div>`, (sh) => {
      sh.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => { closeSheet(); resolve(b.dataset.r === '1'); });
    });
  });
}
function promptSheet({ title, label, value = '', ok }) {
  return new Promise((resolve) => {
    openSheet(`<h2>${esc(title)}</h2><form id="pf"><label class="field"><span>${esc(label)}</span>
      <input class="input" name="v" value="${esc(value)}" ${INPUT_ATTRS} autofocus></label>
      <div class="actions"><button class="btn wide" type="submit">${esc(ok)}</button>
      <button class="btn ghost wide" type="button" data-cancel>Abbrechen</button></div></form>`, (sh) => {
      sh.querySelector('#pf').onsubmit = (e) => { e.preventDefault(); const v = e.target.v.value.trim(); closeSheet(); resolve(v || null); };
      sh.querySelector('[data-cancel]').onclick = () => { closeSheet(); resolve(null); };
    });
  });
}
$('#sheet-backdrop').addEventListener('click', closeSheet);

/* ================= Kopfzeile & Navigation ================= */
function streakNow() { return streakInfo(S.activity, today()); }

function renderTop() {
  const st = streakNow();
  const streak = `<button class="streak ${st.todayDone ? 'on' : ''}" data-tab-go="statistik" aria-label="Streak: ${st.current} Tage, heute ${st.todayCount} von ${STREAK_MIN} Aufgaben">${I.bolt}<span>${st.current}</span></button>`;
  const titles = { pfad: 'Pfad', ueben: 'Üben', listen: 'Listen', statistik: 'Statistik' };
  const left = `<div class="title">${titles[S.tab]}</div>`;
  $('#topbar').innerHTML = left + streak;
}

function go(tab) {
  S.tab = tab; S.detailId = null; S.importState = null;
  render();
  window.scrollTo(0, 0);
}

function render() {
  renderTop();
  document.querySelectorAll('#tabbar button').forEach((b) => {
    if (b.dataset.tab === S.tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  const v = $('#view');
  if (S.tab === 'pfad') v.innerHTML = viewPath();
  else if (S.tab === 'ueben') v.innerHTML = viewPractice();
  else if (S.tab === 'listen') v.innerHTML = S.importState ? viewImport() : S.detailId ? viewListDetail() : viewLists();
  else v.innerHTML = viewStats();
  afterRender();
}

document.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = I[el.dataset.icon]; });
$('#tabbar').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });
$('#topbar').addEventListener('click', (e) => {
  if (e.target.closest('[data-tab-go]')) go('statistik');
});
function switchList() {
  openSheet(`<h2>Liste wählen</h2><div class="actions">${S.lists.map((l) =>
    `<button class="btn ${l.id === S.listId ? '' : 'ghost'} wide" data-l="${l.id}">${esc(l.name)}</button>`).join('')}</div>`, (sh) => {
    sh.querySelectorAll('[data-l]').forEach((b) => b.onclick = () => {
      S.listId = Number(b.dataset.l); S.prefs.listId = S.listId; savePrefs(); closeSheet(); render();
    });
  });
}

/* ================= Lernpfad ================= */
function stationsOf(listId) {
  const ws = wordsOf(listId);
  const out = [];
  for (let i = 0; i < ws.length; i += 7) out.push(ws.slice(i, i + 7));
  if (out.length > 1 && out[out.length - 1].length <= 3) {
    const last = out.pop(); out[out.length - 1] = out[out.length - 1].concat(last);
  }
  return out;
}
function pathOf(listId) {
  return S.path.get(listId) || { listId, passed: 0, best: {}, finalBest: null, finalPassed: false };
}

function emptyLists() {
  return `<div class="empty"><h1>Noch keine Vokabeln</h1>
    <p>Importiere deine erste Liste oder probiere die App mit der Beispielliste aus.</p>
    <div class="actions" style="display:grid;gap:14px;max-width:340px;margin:0 auto">
      <button class="btn wide" data-action="import">Liste importieren</button>
      <button class="btn ghost wide" data-action="sample">Beispielliste laden</button></div></div>`;
}

function viewPath() {
  if (!S.lists.length) return emptyLists();
  const list = listById(S.listId);
  const st = stationsOf(list.id);
  if (!st.length) {
    return `<div class="empty"><h1>${esc(list.name)} ist leer</h1><p>Füge Vokabeln hinzu, dann entsteht hier dein Lernpfad.</p>
      <button class="btn" data-action="open-list" data-id="${list.id}">Liste öffnen</button></div>`;
  }
  const ps = pathOf(list.id);
  const passed = Math.min(ps.passed, st.length);
  const allDone = passed >= st.length;
  const n = st.length + 1;
  const W = 340, rowH = 168, top = 84;
  const pos = Array.from({ length: n }, (_, i) => ({ x: W / 2 + Math.sin(i * 1.15) * 92, y: top + i * rowH }));
  pos[n - 1].x = W / 2; pos[n - 1].y += 14;
  const H = pos[n - 1].y + 90;

  let lines = '';
  for (let i = 0; i < n - 1; i++) {
    const a = pos[i], b = pos[i + 1];
    const done = i < passed;
    const my = (a.y + b.y) / 2;
    lines += `<path d="M${a.x} ${a.y} C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${b.y}" stroke="${done ? 'var(--violet-deep)' : 'var(--locked)'}" stroke-width="10" fill="none" stroke-linecap="round" ${done ? '' : 'stroke-dasharray="2 18"'}/>`;
  }

  const nodes = st.map((words, i) => {
    const state = i < passed ? 'done' : i === passed ? 'current' : 'locked';
    const icon = state === 'done' ? I.check : state === 'current' ? I.star : I.lock;
    const best = ps.best?.[i] ?? 0;
    const ring = state === 'current' ? ringSvg(best / 100, 100, 'var(--violet)') : '';
    return `<button class="node ${state}" style="left:${pos[i].x}px;top:${pos[i].y}px" data-action="station" data-i="${i}"
      aria-label="Station ${i + 1}, ${state === 'done' ? 'geschafft' : state === 'current' ? 'aktuell' : 'gesperrt'}">
      ${state === 'current' ? `<span class="bubble">${best ? 'Weiter' : 'Start'}</span>` : ''}
      ${ring}<span class="tile">${icon}</span><span class="label">Station ${i + 1}</span></button>`;
  }).join('');
  const f = pos[n - 1];
  const fState = ps.finalPassed ? 'done' : allDone ? 'current' : 'locked';
  const finalNode = `<button class="node final ${fState === 'locked' ? 'locked' : fState}" style="left:${f.x}px;top:${f.y}px" data-action="final"
    aria-label="Abschlusstest">${fState === 'current' ? '<span class="bubble">Abschlusstest</span>' : ''}
    <span class="tile">${ps.finalPassed ? I.check : I.trophy}</span><span class="label">Abschlusstest${ps.finalBest != null ? ` ${ps.finalBest} %` : ''}</span></button>`;

  const sub = ps.finalPassed ? `Abschlusstest bestanden mit ${ps.finalBest} %`
    : allDone ? 'Alle Stationen geschafft. Jetzt der Abschlusstest!'
      : `Station ${passed + 1} von ${st.length}, ${plural(wordsOf(list.id).length, 'Wort', 'Wörter')}`;
  return `<div class="unit ${ps.finalPassed ? 'gold' : ''}"><div><h1>${esc(list.name)}</h1><p>${sub}</p></div>
    ${S.lists.length > 1 ? `<button class="unit-switch" data-action="switch-list">Liste wechseln</button>` : ''}</div>
    <div class="path" style="width:${W}px;height:${H}px">
      <svg class="lines" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${lines}</svg>
      ${nodes}${finalNode}</div>`;
}

function ringSvg(frac, size, color) {
  const r = size / 2 - 5, c = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="7"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"
      stroke-dasharray="${(c * Math.min(1, frac)).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`;
}

function openStation(i) {
  const list = listById(S.listId);
  const st = stationsOf(list.id);
  const ps = pathOf(list.id);
  const words = st[i];
  const locked = i > ps.passed;
  const best = ps.best?.[i];
  openSheet(`<h2>Station ${i + 1}</h2>
    <p class="muted">${locked ? `Schließe zuerst Station ${ps.passed + 1} mit mindestens 80 % ab.`
      : `Karteikarten, Eintippen, Lückentext und Sätze. Mit 80 % richtig wird die nächste Station frei.${best != null ? ` Bisher bestes Ergebnis: ${best} %.` : ''}`}</p>
    <div class="word-chips">${words.map((w) => `<span>${esc(w.fr)}</span>`).join('')}</div>
    <div class="actions">${locked ? '<button class="btn ghost wide" data-close>Schließen</button>'
      : `<button class="btn wide" data-go>${i < ps.passed ? 'Wiederholen' : 'Starten'}</button>`}</div>`, (sh) => {
    sh.querySelector('[data-close]')?.addEventListener('click', closeSheet);
    sh.querySelector('[data-go]')?.addEventListener('click', () => { closeSheet(); startStation(i); });
  });
}

function openFinal() {
  const list = listById(S.listId);
  const st = stationsOf(list.id);
  const ps = pathOf(list.id);
  const locked = ps.passed < st.length;
  openSheet(`<h2>Abschlusstest</h2>
    <p class="muted">${locked ? 'Der Abschlusstest wird frei, wenn alle Stationen geschafft sind.'
      : `Alle ${plural(wordsOf(list.id).length, 'Wort', 'Wörter')} der Liste, ohne Karteikarten. Bestanden ab 80 %.${ps.finalBest != null ? ` Bisher bestes Ergebnis: ${ps.finalBest} %.` : ''}`}</p>
    <div class="actions">${locked ? '<button class="btn ghost wide" data-close>Schließen</button>' : '<button class="btn gold wide" data-go>Test starten</button>'}</div>`, (sh) => {
    sh.querySelector('[data-close]')?.addEventListener('click', closeSheet);
    sh.querySelector('[data-go]')?.addEventListener('click', () => { closeSheet(); startFinal(); });
  });
}

function startStation(i) {
  const list = listById(S.listId);
  const words = stationsOf(list.id)[i];
  const tasks = words.map((w) => ({ type: 'card', word: w, from: 'fr' }));
  let dirs = shuffle(words.map((_, k) => (k % 2 ? 'de' : 'fr')));
  const mid = [
    ...words.map((w, k) => ({ type: 'type', word: w, ans: dirs[k] })),
    ...words.filter(canGap).map((w) => ({ type: 'gap', word: w })),
  ];
  tasks.push(...shuffle(mid));
  shuffle(words.filter(canSentence)).slice(0, 2).forEach((w, k) => tasks.push({ type: 'sentence', word: w, ans: k ? 'de' : 'fr' }));
  startSession({ title: `Station ${i + 1}`, tasks, kind: 'station', listId: list.id, station: i });
}

function startFinal() {
  const list = listById(S.listId);
  const tasks = shuffle(wordsOf(list.id)).map((w) =>
    canGap(w) && Math.random() < 0.34 ? { type: 'gap', word: w } : { type: 'type', word: w, ans: Math.random() < 0.5 ? 'fr' : 'de' });
  startSession({ title: 'Abschlusstest', tasks, kind: 'final', listId: list.id, gold: true });
}

/* ================= Freies Üben ================= */
const MODES = [
  { id: 'card', name: 'Karteikarten', desc: 'Umdrehen und selbst einschätzen', icon: 'cards' },
  { id: 'type', name: 'Eintippen', desc: 'Übersetzung tippen, die App prüft', icon: 'keyboard' },
  { id: 'gap', name: 'Lückentext', desc: 'Fehlendes Wort im Satz ergänzen', icon: 'gap' },
  { id: 'sentence', name: 'Satz übersetzen', desc: 'Ganzen Satz tippen, selbst bewerten', icon: 'sentence' },
];

function dueWords() {
  const t = today();
  return S.words.filter((w) => isDue(S.progress.get(w.id), t));
}

function practicePool() {
  const p = S.prefs;
  let ws = p.source === 'due' ? dueWords() : S.words.filter((w) => p.lists.includes(w.listId));
  if (p.mode === 'gap') ws = ws.filter(canGap);
  if (p.mode === 'sentence') ws = ws.filter(canSentence);
  return ws;
}

function viewPractice() {
  if (!S.lists.length) return emptyLists();
  const p = S.prefs;
  p.lists = p.lists.filter((id) => listById(id));
  const due = dueWords().length;
  if (p.source === 'due' && !due) { p.source = 'lists'; if (!p.lists.length) p.lists = S.lists.map((l) => l.id); }
  const pool = practicePool();
  const dirLabel = p.mode === 'sentence' ? 'Richtung' : 'Startsprache';
  const dirs = p.mode === 'card' || p.mode === 'type'
    ? [['fr-de', 'Französisch'], ['de-fr', 'Deutsch']]
    : [['fr-de', 'Französisch → Deutsch'], ['de-fr', 'Deutsch → Französisch']];
  const count = Math.min(p.count === 0 ? pool.length : p.count, pool.length);
  return `
    <button class="due" data-action="src-due" aria-pressed="${p.source === 'due'}" ${due ? '' : 'disabled'}>
      <span class="num">${due}</span><span><strong>Fällige Wörter</strong><br><span class="muted small">${due ? 'Wörter aus dem Karteikasten, die heute dran sind' : 'Heute ist nichts fällig. Wörter kommen in den Karteikasten, sobald du sie einmal geübt hast.'}</span></span></button>
    <h2 class="section-title">Oder Listen wählen</h2>
    <div class="choice">${S.lists.map((l) => `<button data-action="src-list" data-id="${l.id}" aria-pressed="${p.source === 'lists' && p.lists.includes(l.id)}">${esc(l.name)}</button>`).join('')}</div>
    <h2 class="section-title">Modus</h2>
    <div class="modes">${MODES.map((m) => `<button class="mode" data-action="mode" data-id="${m.id}" aria-pressed="${p.mode === m.id}">${I[m.icon]}<strong>${m.name}</strong><small>${m.desc}</small></button>`).join('')}</div>
    ${p.mode === 'gap' ? '' : `<h2 class="section-title">${dirLabel}</h2>
    <div class="choice">${dirs.map(([id, name]) => `<button data-action="dir" data-id="${id}" aria-pressed="${p.dir === id}">${name}</button>`).join('')}</div>`}
    <h2 class="section-title">Anzahl</h2>
    <div class="choice">${[10, 20, 0].map((c) => `<button data-action="count" data-id="${c}" aria-pressed="${p.count === c}">${c || 'Alle'}</button>`).join('')}</div>
    <div style="margin-top:28px"><button class="btn wide" data-action="practice-start" ${count ? '' : 'disabled'}>${count ? `${plural(count, 'Aufgabe', 'Aufgaben')} starten` : 'Keine passenden Wörter'}</button>
    ${!count && pool.length === 0 && (p.mode === 'gap' || p.mode === 'sentence') ? '<p class="muted small" style="margin-top:10px">Für diesen Modus brauchen die Wörter einen französischen und deutschen Beispielsatz (beim Lückentext auch eine Lücke).</p>' : ''}</div>`;
}

function buildTasks(words, mode, dir) {
  const ans = dir === 'fr-de' ? 'de' : 'fr';
  return words.map((w) => {
    if (mode === 'card') return { type: 'card', word: w, from: dir === 'fr-de' ? 'fr' : 'de' };
    if (mode === 'gap') return { type: 'gap', word: w };
    if (mode === 'sentence') return { type: 'sentence', word: w, ans };
    return { type: 'type', word: w, ans };
  });
}

function startPractice() {
  const p = S.prefs;
  let pool = shuffle(practicePool());
  if (p.source === 'due') {
    // Niedrige Fächer zuerst
    pool.sort((a, b) => (S.progress.get(a.id)?.box ?? 1) - (S.progress.get(b.id)?.box ?? 1));
  }
  if (p.count) pool = pool.slice(0, p.count);
  const name = MODES.find((m) => m.id === p.mode).name;
  startSession({ title: name, tasks: buildTasks(shuffle(pool), p.mode, p.dir), kind: 'free' });
}

/* ================= Listen ================= */
function viewLists() {
  if (!S.lists.length) return emptyLists() + dataSection();
  return `<div class="row"><button class="btn grow" data-action="import">${I.plus}Importieren</button>
      <button class="btn ghost grow" data-action="new-list">Neue Liste</button></div>
    <div style="margin-top:20px">${S.lists.map((l) => {
      const ws = wordsOf(l.id);
      const st = stationsOf(l.id);
      const ps = pathOf(l.id);
      const frac = st.length ? Math.min(ps.passed, st.length) / st.length : 0;
      return `<button class="list-card" data-action="open-list" data-id="${l.id}">
        <svg class="mini-ring" width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">${miniRing(frac, ps.finalPassed)}</svg>
        <span class="grow"><strong>${esc(l.name)}</strong><span class="muted small">${plural(ws.length, 'Wort', 'Wörter')}, ${Math.min(ps.passed, st.length)} von ${plural(st.length, 'Station', 'Stationen')}${ps.finalPassed ? ', Abschlusstest bestanden' : ''}${l.unsicher?.length ? `, ${l.unsicher.length} nachzutragen` : ''}</span></span></button>`;
    }).join('')}</div>${dataSection()}`;
}

function miniRing(frac, gold) {
  const r = 18, c = 2 * Math.PI * r;
  return `<circle cx="22" cy="22" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="5"/>
    <circle cx="22" cy="22" r="${r}" fill="none" stroke="${gold ? 'var(--gold)' : 'var(--violet)'}" stroke-width="5" stroke-linecap="round"
    stroke-dasharray="${(c * frac).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 22 22)"/>`;
}

function dataSection() {
  return `<h2 class="section-title">Datensicherung</h2>
    <div class="panel"><p class="muted small" id="persist-info">Speicherstatus wird geprüft …</p>
      <p class="muted small" style="margin-top:6px">${S.prefs.lastBackup ? `Letztes Backup: ${new Date(S.prefs.lastBackup).toLocaleDateString('de-DE')}` : 'Noch kein Backup erstellt.'}</p>
      <div class="row" style="margin-top:14px"><button class="btn ghost grow small" data-action="backup">Backup exportieren</button>
      <button class="btn ghost grow small" data-action="restore">Backup wiederherstellen</button></div></div>`;
}

function viewListDetail() {
  const l = listById(S.detailId);
  if (!l) { S.detailId = null; return viewLists(); }
  const ws = wordsOf(l.id);
  return `<div class="row"><button class="icon-btn" data-action="back-lists" aria-label="Zurück">${I.back}</button>
      <h1 class="grow" style="overflow-wrap:anywhere">${esc(l.name)}</h1></div>
    <div class="row" style="margin-top:12px"><button class="btn small" data-action="add-word">${I.plus}Vokabel</button>
      <button class="btn ghost small" data-action="rename-list">Umbenennen</button>
      <button class="btn danger small" data-action="delete-list">Löschen</button></div>
    ${l.unsicher?.length ? `<div class="todo" style="margin-top:18px"><h3>Noch nachzutragen</h3>
      <p class="muted small">Diese Einträge konnten beim Import nicht gelesen werden. Schau im Buch nach und füge sie über „Vokabel“ hinzu.</p>
      <ul>${l.unsicher.map((u, i) => `<li><span>${esc(u)}</span><button class="link" data-action="todo-done" data-i="${i}">Erledigt</button></li>`).join('')}</ul></div>` : ''}
    <div class="words">${ws.length ? ws.map((w) => {
      const p = S.progress.get(w.id);
      const box = p?.box ?? 0;
      return `<button class="word-row" data-action="edit-word" data-id="${w.id}">
        <span class="grow"><span class="fr">${frDisplay(w)}</span><br><span class="de">${esc(w.de.join(', '))}</span></span>
        <span class="boxdots" aria-label="${box ? `Fach ${box} von 5` : 'noch nicht geübt'}">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= box ? 'on' : ''}"></i>`).join('')}</span></button>`;
    }).join('') : '<p class="muted" style="margin-top:20px">Diese Liste hat noch keine Vokabeln.</p>'}</div>`;
}

function wordForm(w = {}) {
  const v = (x) => esc(x ?? '');
  return `<h2>${w.id ? 'Vokabel bearbeiten' : 'Vokabel hinzufügen'}</h2>
  <form id="wf">
    <label class="field"><span>Französisch (mit Artikel)</span><input class="input" name="fr" lang="fr" value="${v(w.fr)}" ${INPUT_ATTRS} autofocus></label>
    <label class="field"><span>Genus</span><select class="input" name="genus">
      <option value="">keins</option><option value="m" ${w.genus === 'm' ? 'selected' : ''}>maskulin (m)</option><option value="f" ${w.genus === 'f' ? 'selected' : ''}>feminin (f)</option></select></label>
    <label class="field"><span>Deutsch (eine Übersetzung pro Zeile)</span><textarea class="input" name="de" ${INPUT_ATTRS}>${v((w.de || []).join('\n'))}</textarea></label>
    <label class="field"><span>Französische Alternativen (eine pro Zeile, optional)</span><textarea class="input" name="alt" lang="fr" ${INPUT_ATTRS}>${v((w.fr_alternativen || []).join('\n'))}</textarea></label>
    <label class="field"><span>Beispielsatz Französisch</span><textarea class="input" name="satz_fr" lang="fr" ${INPUT_ATTRS}>${v(w.satz_fr)}</textarea></label>
    <label class="field"><span>Beispielsatz Deutsch</span><textarea class="input" name="satz_de" ${INPUT_ATTRS}>${v(w.satz_de)}</textarea></label>
    <label class="field"><span>Lücke (genau so, wie sie im französischen Satz steht)</span><input class="input" name="luecke" lang="fr" value="${v(w.luecke)}" ${INPUT_ATTRS}></label>
    <label class="field"><span>Satzquelle</span><select class="input" name="satz_quelle">
      <option value="">unbekannt</option><option value="buch" ${w.satz_quelle === 'buch' ? 'selected' : ''}>Buch</option><option value="ki" ${w.satz_quelle === 'ki' ? 'selected' : ''}>KI</option></select></label>
    <label class="field"><span>Hinweis (optional)</span><input class="input" name="hinweis" value="${v(w.hinweis)}" ${INPUT_ATTRS}></label>
    <div id="wf-msg" style="margin-top:12px"></div>
    <div class="actions"><button class="btn wide" type="submit">Speichern</button>
      ${w.id ? '<button class="btn danger wide" type="button" data-del>Vokabel löschen</button>' : ''}
      <button class="btn ghost wide" type="button" data-cancel>Abbrechen</button></div>
  </form>`;
}

function openWordEditor(word, listId) {
  openSheet(wordForm(word || {}), (sh) => {
    const f = sh.querySelector('#wf');
    sh.querySelector('[data-cancel]').onclick = closeSheet;
    sh.querySelector('[data-del]')?.addEventListener('click', async () => {
      if (!(await confirmSheet({ title: 'Vokabel löschen?', text: `„${word.fr}“ und ihr Lernstand werden gelöscht.`, ok: 'Löschen', danger: true }))) return;
      await db.deleteWord(word.id); await load(); render(); toast('Vokabel gelöscht');
    });
    f.onsubmit = async (e) => {
      e.preventDefault();
      const lines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);
      const raw = {
        fr: f.fr.value, genus: f.genus.value || null, de: lines(f.de.value), fr_alternativen: lines(f.alt.value),
        satz_fr: f.satz_fr.value, satz_de: f.satz_de.value, luecke: f.luecke.value, satz_quelle: f.satz_quelle.value, hinweis: f.hinweis.value,
      };
      const r = normalizeWord(raw);
      if (r.errors.length) {
        sh.querySelector('#wf-msg').innerHTML = `<div class="msg error">Bitte ergänzen: ${esc(r.errors.join(', '))}.</div>`;
        return;
      }
      const lid = word?.listId ?? listId;
      const dup = wordsOf(lid).find((x) => x.id !== word?.id && dupKey(x.fr) === dupKey(r.word.fr));
      if (dup && !f.dataset.dupOk) {
        f.dataset.dupOk = '1';
        sh.querySelector('#wf-msg').innerHTML = '<div class="msg warn">Dieses Wort gibt es in der Liste schon. Tippe noch einmal auf „Speichern“, um es trotzdem zu speichern.</div>';
        return;
      }
      const rec = { ...(word || { created: Date.now() }), ...r.word, listId: lid };
      if (word) await db.put('words', rec); else await db.addWords([rec]);
      db.requestPersistence();
      await load(); closeSheet(); render();
      toast(r.warnings.length ? `Gespeichert. Hinweis: ${r.warnings[0]}` : 'Gespeichert');
    };
  });
}

/* ================= Import ================= */
function viewImport() {
  const s = S.importState;
  if (!s.preview) {
    return `<div class="row"><button class="icon-btn" data-action="back-lists" aria-label="Zurück">${I.back}</button><h1>Importieren</h1></div>
      <p class="muted" style="margin-top:10px">Füge den JSON-Text ein oder wähle eine Datei. Mehrere Blöcke hintereinander und Codeblock-Zeichen sind in Ordnung.</p>
      <label class="field"><span>Text einfügen</span><textarea class="input" id="imp-text" style="min-height:220px;font-family:ui-monospace,Menlo,monospace;font-size:0.9rem" ${INPUT_ATTRS} placeholder='{ "version": 1, "liste": "Unité 1", "vokabeln": [ … ] }'>${esc(s.text || '')}</textarea></label>
      <div class="row" style="margin-top:16px"><button class="btn grow" data-action="imp-check">Prüfen</button>
        <button class="btn ghost grow" data-action="imp-file">Datei wählen</button></div>
      <input type="file" id="imp-file" accept=".json,.txt,application/json,text/plain" hidden>
      ${s.errorsOnly ? errorBox(s.errorsOnly) : ''}`;
  }
  const r = s.preview;
  const total = r.lists.reduce((n, l) => n + l.entries.filter((e) => e.include).length, 0);
  return `<div class="row"><button class="icon-btn" data-action="imp-back" aria-label="Zurück">${I.back}</button><h1>Vorschau</h1></div>
    ${r.errors.length ? errorBox(r.errors, 'Diese Teile werden nicht übernommen:') : ''}
    ${r.warnings.length ? `<div class="msg warn" style="margin-top:12px"><ul>${r.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>` : ''}
    ${r.lists.map((l, li) => {
      const exists = S.lists.find((x) => x.name.toLowerCase() === l.name.toLowerCase());
      const dups = l.entries.filter((e) => e.duplicate).length;
      return `<h2 class="section-title">${esc(l.name)}</h2>
      <p class="muted small">${exists ? 'Wird zur vorhandenen Liste hinzugefügt.' : 'Neue Liste.'} ${plural(l.entries.length, 'Vokabel', 'Vokabeln')}${dups ? `, davon ${dups} doppelt (abgewählt)` : ''}.</p>
      ${l.unsicher.length ? `<div class="todo" style="margin-top:12px"><h3>Unsicher, bitte nachtragen</h3>
        <p class="muted small">Diese Einträge konnten nicht gelesen werden. Sie werden in der Liste unter „Noch nachzutragen“ gespeichert, damit du sie später ergänzen kannst.</p>
        <ul>${l.unsicher.map((u) => `<li>${esc(u)}</li>`).join('')}</ul></div>` : ''}
      <div style="margin-top:8px">${l.entries.map((e, ei) => `<label class="prev-item">
        <input type="checkbox" data-action="imp-toggle" data-l="${li}" data-e="${ei}" ${e.include ? 'checked' : ''}>
        <span class="grow"><strong>${frDisplay(e.word)}</strong> <span class="muted">${esc(e.word.de.join(', '))}</span><br>
          ${e.duplicate ? `<span class="tag dup">${e.duplicate === 'existing' ? 'schon in der Liste' : 'doppelt im Import'}</span>` : '<span class="tag new">neu</span>'}
          ${e.warnings.map((w) => `<span class="tag warn">${esc(w)}</span>`).join('')}</span></label>`).join('')}</div>`;
    }).join('')}
    <div style="margin-top:26px" class="ex-actions"><button class="btn wide" data-action="imp-save" ${total || r.lists.some((l) => l.unsicher.length) ? '' : 'disabled'}>${plural(total, 'Vokabel', 'Vokabeln')} speichern</button>
    <button class="btn ghost wide" data-action="imp-back">Zurück zum Text</button></div>`;
}

function errorBox(errors, title = '') {
  return `<div class="msg error" style="margin-top:14px">${title ? `<strong>${esc(title)}</strong>` : ''}<ul>${errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>`;
}

function runImportCheck(text) {
  S.importState.text = text;
  const r = parseImport(text);
  if (!r.lists.length) {
    S.importState.errorsOnly = r.errors.length ? r.errors : ['Keine Vokabeln gefunden.'];
    S.importState.preview = null;
  } else {
    const existing = new Map(S.lists.map((l) => [l.name.toLowerCase(), new Set(wordsOf(l.id).map((w) => dupKey(w.fr)))]));
    markDuplicates(r.lists, existing);
    S.importState.preview = r;
    S.importState.errorsOnly = null;
  }
  render(); window.scrollTo(0, 0);
}

async function saveImport() {
  const r = S.importState.preview;
  let count = 0, firstList = null;
  for (const l of r.lists) {
    let list = S.lists.find((x) => x.name.toLowerCase() === l.name.toLowerCase());
    if (!list) {
      const id = await db.put('lists', { name: l.name, created: Date.now(), unsicher: [] });
      list = { id, name: l.name, unsicher: [] };
      S.lists.push(list);
    }
    if (l.unsicher.length) {
      const fresh = await db.get('lists', list.id);
      fresh.unsicher = [...(fresh.unsicher || []), ...l.unsicher];
      await db.put('lists', fresh);
    }
    const now = Date.now();
    const add = l.entries.filter((e) => e.include).map((e, k) => ({ ...e.word, listId: list.id, created: now + k }));
    if (add.length) await db.addWords(add);
    count += add.length;
    firstList ??= list.id;
  }
  db.requestPersistence();
  await load();
  S.importState = null;
  if (firstList) { S.listId = firstList; S.prefs.listId = firstList; savePrefs(); }
  S.detailId = firstList;
  render(); window.scrollTo(0, 0);
  toast(`${plural(count, 'Vokabel', 'Vokabeln')} gespeichert`);
}

async function loadSample() {
  try {
    const res = await fetch('beispiel/unite-1.json');
    const text = await res.text();
    S.tab = 'listen'; S.importState = { text };
    runImportCheck(text);
  } catch {
    toast('Die Beispielliste konnte nicht geladen werden.');
  }
}

/* ================= Backup ================= */
async function exportBackup() {
  const data = await db.exportAll();
  const payload = { app: 'vokabeltrainer-fr', format: 1, exportiert: new Date().toISOString(), daten: data };
  const name = `vokabeln-backup-${today()}.json`;
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  const file = typeof File === 'function' ? new File([blob], name, { type: 'application/json' }) : null;
  const touch = navigator.maxTouchPoints > 1;
  let done = false;
  if (touch && file && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Vokabel-Backup' }); done = true; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  if (!done) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  S.prefs.lastBackup = Date.now(); savePrefs();
  render();
  toast('Backup erstellt. Speichere die Datei z. B. in „Dateien“.');
}

export function validateBackup(obj) {
  if (!obj || obj.app !== 'vokabeltrainer-fr' || !obj.daten) return 'Das ist keine Backup-Datei dieser App.';
  for (const k of db.STORES) if (obj.daten[k] && !Array.isArray(obj.daten[k])) return `Die Backup-Datei ist beschädigt (${k}).`;
  if (!Array.isArray(obj.daten.lists) || !Array.isArray(obj.daten.words)) return 'Die Backup-Datei enthält keine Listen.';
  return null;
}

async function restoreBackup(file) {
  let obj;
  try { obj = JSON.parse(await file.text()); } catch { toast('Die Datei ist kein gültiges JSON.'); return; }
  const err = validateBackup(obj);
  if (err) { toast(err); return; }
  const d = obj.daten;
  const ok = await confirmSheet({
    title: 'Backup wiederherstellen?',
    text: `Das Backup vom ${new Date(obj.exportiert).toLocaleDateString('de-DE')} enthält ${plural(d.lists.length, 'Liste', 'Listen')} und ${plural(d.words.length, 'Vokabel', 'Vokabeln')}. Alle aktuellen Daten in der App werden dadurch ersetzt.`,
    ok: 'Wiederherstellen', danger: true,
  });
  if (!ok) return;
  await db.replaceAll(d);
  await load(); render();
  toast('Backup wiederhergestellt');
}

/* ================= Statistik ================= */
function viewStats() {
  const st = streakNow();
  const t = today();
  const days = Array.from({ length: 14 }, (_, i) => addDays(t, i - 13));
  const vals = days.map((d) => S.activity[d] || 0);
  const max = Math.max(STREAK_MIN * 1.5, ...vals);
  const wd = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const bars = days.map((d, i) => {
    const v = vals[i];
    const label = `${parseDay(d).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'numeric' })}: ${plural(v, 'Aufgabe', 'Aufgaben')}`;
    return `<button class="bar ${v < STREAK_MIN ? 'weak' : ''} ${d === t ? 'today' : ''}" data-action="bar" data-tip="${esc(label)}" title="${esc(label)}" aria-label="${esc(label)}"><i style="height:${(v / max) * 100}%"></i></button>`;
  }).join('');

  const listRows = S.lists.map((l) => {
    const ws = wordsOf(l.id);
    const boxes = [0, 0, 0, 0, 0, 0];
    ws.forEach((w) => { boxes[S.progress.get(w.id)?.box ?? 0]++; });
    const stn = stationsOf(l.id), ps = pathOf(l.id);
    return `<div class="panel" style="margin-top:10px"><div class="row"><strong class="grow">${esc(l.name)}</strong>
      <span class="muted small">${Math.min(ps.passed, stn.length)}/${stn.length} Stationen${ps.finalPassed ? ', Test bestanden' : ''}</span></div>
      <div class="stackbar" role="img" aria-label="${boxes.map((b, i) => `${i ? `Fach ${i}` : 'neu'}: ${b}`).join(', ')}">${boxes.map((b, i) => b ? `<i style="flex:${b};background:${BOX_COLORS[i]}"></i>` : '').join('')}</div></div>`;
  }).join('');

  const hard = S.words.map((w) => ({ w, p: S.progress.get(w.id) })).filter((x) => x.p && x.p.wrong > 0)
    .sort((a, b) => b.p.wrong - a.p.wrong || (b.p.wrong / (b.p.right + b.p.wrong)) - (a.p.wrong / (a.p.right + a.p.wrong))).slice(0, 10);

  return `<div class="stat-hero">
      <div class="panel"><span class="muted small">Streak</span><strong class="${st.todayDone ? 'gold' : ''}">${plural(st.current, 'Tag', 'Tage')}</strong>
        <span class="muted small">${st.todayDone ? 'Heute geschafft' : `Heute ${st.todayCount} von ${STREAK_MIN} Aufgaben`}</span></div>
      <div class="panel"><span class="muted small">Rekord</span><strong>${plural(st.best, 'Tag', 'Tage')}</strong>
        <span class="muted small">Ein Tag zählt ab ${STREAK_MIN} Aufgaben</span></div></div>
    <h2 class="section-title">Aktivität der letzten 14 Tage</h2>
    <div class="panel"><div class="bars">${bars}<div class="goal" style="bottom:${(STREAK_MIN / max) * 100}%"></div></div>
      <div class="bar-axis">${days.map((d) => `<span>${wd[parseDay(d).getDay()]}</span>`).join('')}</div>
      <p class="tip" id="bar-tip">Gestrichelte Linie: Tagesziel von ${STREAK_MIN} Aufgaben. Tippe auf einen Balken für Details.</p></div>
    <h2 class="section-title">Fortschritt pro Liste</h2>
    ${S.lists.length ? `<div class="legend">${['neu', 'Fach 1', 'Fach 2', 'Fach 3', 'Fach 4', 'Fach 5'].map((n, i) => `<span><i style="background:${BOX_COLORS[i]}"></i>${n}</span>`).join('')}</div>${listRows}` : '<p class="muted">Noch keine Listen.</p>'}
    <h2 class="section-title">Schwierigste Wörter</h2>
    ${hard.length ? `<div class="panel hard"><ol>${hard.map(({ w, p }) => `<li><span><strong>${esc(w.fr)}</strong> <span class="muted">${esc(w.de[0])}</span></span><span class="muted small">${p.wrong}× falsch, ${p.right}× richtig</span></li>`).join('')}</ol></div>` : '<p class="muted">Noch keine Fehler gesammelt.</p>'}`;
}
const BOX_COLORS = ['#3a3542', '#4a3683', '#5f43a8', '#7a55d6', '#9f6bff', '#c9a9ff'];

/* ================= Übungs-Engine ================= */
const exEl = $('#exercise');

function startSession(opts) {
  if (!opts.tasks.length) { toast('Dafür gibt es keine passenden Wörter.'); return; }
  X = { ...opts, i: 0, results: [], start: Date.now(), pending: null, shift: false };
  $('#toast').hidden = true;
  exEl.hidden = false;
  document.body.style.overflow = 'hidden';
  renderTask();
}

function endSessionUI() {
  exEl.hidden = true; exEl.innerHTML = '';
  document.body.style.overflow = '';
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  X = null;
  render();
}

function othersFor(word, lang) {
  const out = [];
  for (const w of S.words) {
    if (w.id === word.id) continue;
    if (lang === 'fr') {
      [w.fr, ...(w.fr_alternativen || [])].forEach((t) => out.push({ text: t, label: w.de[0] }));
      if (w.luecke) out.push({ text: w.luecke, label: w.de[0] });
    } else {
      w.de.forEach((t) => out.push({ text: t, label: w.fr }));
    }
  }
  return out;
}

function topBar() {
  const frac = X.i / X.tasks.length;
  return `<div class="ex-top ${X.gold ? 'gold' : ''}"><button class="icon-btn" data-ex="quit" aria-label="Übung beenden">${I.close}</button>
    <div class="progress" role="progressbar" aria-valuenow="${X.i}" aria-valuemax="${X.tasks.length}"><i style="width:${frac * 100}%"></i></div></div>`;
}

function charBar() {
  const chars = ['é', 'è', 'ê', 'à', 'â', 'ç', 'î', 'ï', 'ô', 'û', 'ù', 'ë', 'œ'];
  return `<div class="chars" aria-label="Französische Sonderzeichen">${chars.map((c) => `<button type="button" data-char="${c}">${X.shift ? c.toUpperCase() : c}</button>`).join('')}
    <button type="button" data-ex="shift" aria-pressed="${X.shift}" aria-label="Großbuchstaben">⇧</button></div>`;
}

function renderTask() {
  const task = X.tasks[X.i];
  X.pending = null;
  let body = '';
  const w = task.word;
  const meta = (extra = '') => `<div class="ex-meta"><span>${esc(X.title)}</span>${extra}</div>`;

  if (task.type === 'card') {
    const front = task.from === 'fr'
      ? `<span class="w">${frDisplay(w)}</span>` : `<span class="w">${esc(w.de.join(', '))}</span>`;
    const back = task.from === 'fr'
      ? `<span class="w">${esc(w.de.join(', '))}</span>${w.satz_de ? `<span class="s">${esc(w.satz_de)}</span>` : ''}`
      : `<span class="w">${frDisplay(w)}</span>${w.satz_fr ? `<span class="s">${esc(w.satz_fr)}</span>` : ''}`;
    body = `${meta()}<p class="prompt">Weißt du es?</p>
      <div class="card3d"><button class="flip" id="flip" aria-label="Karte umdrehen">
        <span class="face front">${front}${w.hinweis ? `<span class="s">${esc(w.hinweis)}</span>` : ''}<span class="tap">Zum Umdrehen tippen</span></span>
        <span class="face back">${back}</span></button></div>
      <div class="row" id="card-say" style="justify-content:center;min-height:46px">${task.from === 'fr' ? speakBtn(w.fr) : ''}</div>
      <div class="ex-actions" id="card-actions"><button class="btn wide" data-ex="flip">Umdrehen</button></div>`;
  } else if (task.type === 'type') {
    const lvl = levelOf(S.progress.get(w.id), task.ans);
    body = `${meta(`<span class="level">Stufe ${LEVELS[lvl]}</span>`)}
      <p class="prompt">${task.ans === 'de' ? 'Übersetze ins Deutsche' : 'Übersetze ins Französische'}</p>
      <div class="big-word">${task.ans === 'de' ? `<span class="w">${frDisplay(w)}</span>${speakBtn(w.fr)}` : `<span class="w">${esc(w.de.join(', '))}</span>`}</div>
      ${w.hinweis ? `<p class="hint-line">${esc(w.hinweis)}</p>` : ''}
      ${answerInput(task.ans)}`;
  } else if (task.type === 'gap') {
    const lvl = levelOf(S.progress.get(w.id), 'fr');
    const i = gapIndex(w);
    const s = w.satz_fr;
    body = `${meta(`<span class="level">Stufe ${LEVELS[lvl]}</span>`)}
      <p class="prompt">Ergänze das fehlende Wort</p>
      <div class="helper">${esc(w.satz_de)}</div>
      <p class="sentence" style="margin-bottom:18px">${esc(s.slice(0, i))}<span class="gap">&nbsp;?&nbsp;</span>${esc(s.slice(i + w.luecke.length))}</p>
      ${answerInput('fr')}`;
  } else {
    const fromFr = task.ans === 'de';
    body = `${meta()}<p class="prompt">${fromFr ? 'Übersetze den Satz ins Deutsche' : 'Übersetze den Satz ins Französische'}</p>
      <div class="big-word"><span class="sentence">${esc(fromFr ? w.satz_fr : w.satz_de)}</span>${fromFr ? speakBtn(w.satz_fr) : ''}</div>
      <textarea class="input answer" id="answer" lang="${task.ans}" rows="3" ${INPUT_ATTRS} placeholder="Deine Übersetzung" enterkeyhint="done"></textarea>
      ${task.ans === 'fr' ? charBar() : ''}
      <div id="fb"></div>
      <div class="ex-actions" id="actions"><button class="btn wide" data-ex="reveal">Lösung zeigen</button></div>`;
  }
  exEl.innerHTML = `<div class="ex-inner">${topBar()}${body}</div>`;
  exEl.scrollTop = 0;
  const inp = $('#answer', exEl);
  if (inp) setTimeout(() => inp.focus({ preventScroll: true }), 30);
}

function answerInput(lang) {
  return `<input class="input answer" id="answer" lang="${lang}" ${INPUT_ATTRS} enterkeyhint="go" placeholder="${lang === 'fr' ? 'Auf Französisch' : 'Auf Deutsch'}">
    ${lang === 'fr' ? charBar() : ''}
    <div id="fb"></div>
    <div class="ex-actions" id="actions"><button class="btn wide" data-ex="check">Prüfen</button>
    <button class="link" data-ex="dunno">Weiß ich nicht</button></div>`;
}

function diffHtml(parts) {
  return parts.map(([k, s]) => k === 'ok' ? esc(s) : `<span class="${k}">${esc(s)}</span>`).join('');
}

function doCheck(dunno = false) {
  const task = X.tasks[X.i];
  if (X.pending) return;
  const w = task.word;
  const inp = $('#answer', exEl);
  const value = dunno ? '' : inp.value;
  if (!dunno && !basic(value)) { inp.focus(); return; }
  const lang = task.type === 'gap' ? 'fr' : task.ans;
  const targets = task.type === 'gap' ? [w.luecke] : lang === 'fr' ? [w.fr, ...(w.fr_alternativen || [])] : w.de;
  const level = levelOf(S.progress.get(w.id), lang);
  const r = checkAnswer({ input: value, targets, lang, level, gap: task.type === 'gap', others: othersFor(w, lang) });
  X.pending = { correct: r.ok, checked: true, lang, input: value, result: r };
  inp.readOnly = true;
  showCheckFeedback();
}

function showCheckFeedback() {
  const task = X.tasks[X.i];
  const w = task.word;
  const { result: r, input, correct } = X.pending;
  const overridden = correct && !r.ok;
  const solution = task.type === 'gap'
    ? `<span class="lbl">Satz</span><span class="sol">${esc(w.satz_fr)} ${speakBtn(w.satz_fr)}</span>`
    : `<span class="lbl">Lösung</span><span class="sol">${esc(r.expected)}${speakBtn(task.ans === 'fr' ? r.expected : w.fr)}</span>`;
  const otherAnswers = task.type === 'type'
    ? (task.ans === 'de' ? w.de : [w.fr, ...(w.fr_alternativen || [])]).filter((x) => x !== r.expected) : [];
  let html;
  if (correct) {
    html = `<div class="feedback ok"><h2>${I.check.replace('<svg', '<svg width="26" height="26"')}${overridden ? 'Als richtig gewertet' : r.exact ? 'Richtig!' : 'Richtig, mit Hinweis'}</h2>
      ${!r.exact && !overridden ? `<div class="line"><span class="lbl">Deine Antwort</span><span class="diff">${diffHtml(diffParts(input, r.expected).input)}</span></div>` : ''}
      <div class="line">${solution}</div>
      ${r.hints.length && !overridden ? `<ul>${r.hints.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
      ${otherAnswers.length ? `<p class="line muted small">Auch richtig: ${esc(otherAnswers.join(', '))}</p>` : ''}</div>`;
  } else {
    const d = basic(input) ? diffParts(input, r.expected) : null;
    html = `<div class="feedback bad"><h2>${input ? 'Leider falsch' : 'Das ist die Lösung'}</h2>
      ${d ? `<div class="line"><span class="lbl">Deine Antwort</span><span class="diff">${diffHtml(d.input)}</span></div>
        <div class="line"><span class="lbl">Richtig</span><span class="sol"><span class="diff">${diffHtml(d.expected)}</span>${task.type === 'gap' ? '' : speakBtn(task.ans === 'fr' ? r.expected : w.fr)}</span></div>
        ${task.type === 'gap' ? `<div class="line">${solution}</div>` : ''}` : `<div class="line">${solution}</div>`}
      ${r.hints.length ? `<ul>${r.hints.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
      ${otherAnswers.length ? `<p class="line muted small">Auch richtig: ${esc(otherAnswers.join(', '))}</p>` : ''}</div>`;
  }
  $('#fb', exEl).innerHTML = html;
  $('#actions', exEl).innerHTML = `<button class="btn wide ${correct ? 'green' : 'red'}" data-ex="next">Weiter</button>
    ${!correct && input ? '<button class="btn ghost wide" data-ex="override">War doch richtig</button>' : ''}`;
  exEl.querySelectorAll('.chars').forEach((c) => c.remove());
  $('#actions', exEl).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function revealSentence() {
  const task = X.tasks[X.i];
  const w = task.word;
  const inp = $('#answer', exEl);
  inp.readOnly = true;
  const model = task.ans === 'fr' ? w.satz_fr : w.satz_de;
  const d = basic(inp.value) ? diffParts(inp.value, model) : null;
  $('#fb', exEl).innerHTML = `<div class="feedback neutral"><h2>Musterlösung</h2>
    <div class="line"><span class="sol">${esc(model)}${speakBtn(w.satz_fr)}</span></div>
    ${d && d.similar ? `<div class="line"><span class="lbl">Unterschiede zu deiner Antwort</span><span class="diff">${diffHtml(d.input)}</span></div>` : ''}
    ${w.satz_quelle === 'ki' ? '<p class="line muted small">Dieser Satz stammt von einer KI. Andere Formulierungen können auch richtig sein.</p>' : ''}
    <p class="line">Wie war deine Übersetzung?</p></div>`;
  $('#actions', exEl).innerHTML = `<div class="btn-pair"><button class="btn red" data-ex="self" data-ok="0">Nicht richtig</button>
    <button class="btn green" data-ex="self" data-ok="1">Richtig</button></div>`;
  exEl.querySelectorAll('.chars').forEach((c) => c.remove());
  $('#actions', exEl).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

async function commit(correct, opts = {}) {
  const task = X.tasks[X.i];
  const t = today();
  const w = task.word;
  const prev = S.progress.get(w.id) || newProgress(w.id, t);
  const next = applyAnswer(prev, { correct, today: t, checked: !!opts.checked, lang: opts.lang });
  const before = streakNow();
  S.progress.set(w.id, next);
  S.activity[t] = (S.activity[t] || 0) + 1;
  X.results.push({ task, correct, graded: task.type !== 'card' });
  try {
    await db.batch(['progress', 'activity'], (s) => { s.progress.put(next); s.activity.put({ day: t, count: S.activity[t] }); });
  } catch (e) {
    toast('Speichern fehlgeschlagen: ' + (e?.message || e));
  }
  const after = streakNow();
  if (!before.todayDone && after.todayDone) toast(`Tagesziel geschafft! Streak: ${plural(after.current, 'Tag', 'Tage')}`);
}

async function nextTask() {
  if (X.pending) {
    const p = X.pending;
    await commit(p.correct, { checked: p.checked, lang: p.lang });
  }
  X.i++;
  if (X.i >= X.tasks.length) await finishSession();
  else renderTask();
}

async function finishSession() {
  const graded = X.results.filter((r) => r.graded);
  const base = graded.length ? graded : X.results;
  const right = base.filter((r) => r.correct).length;
  const score = pct(right, base.length);
  const secs = Math.round((Date.now() - X.start) / 1000);
  const wrongWords = [];
  const seen = new Set();
  for (const r of X.results) if (!r.correct && !seen.has(r.task.word.id)) { seen.add(r.task.word.id); wrongWords.push(r.task); }

  let headline = 'Übung beendet', medal = 'violet', note = '';
  if (X.kind === 'station' || X.kind === 'final') {
    const ps = { ...pathOf(X.listId), best: { ...(pathOf(X.listId).best || {}) } };
    const passed = score >= 80;
    if (X.kind === 'station') {
      ps.best[X.station] = Math.max(ps.best[X.station] || 0, score);
      if (passed) ps.passed = Math.max(ps.passed, X.station + 1);
      headline = passed ? `Station ${X.station + 1} geschafft!` : 'Noch nicht ganz';
      note = passed ? (ps.passed > X.station + 1 ? '' : 'Die nächste Station ist frei.') : 'Du brauchst 80 % richtig. Versuch es gleich noch einmal.';
    } else {
      ps.finalBest = Math.max(ps.finalBest || 0, score);
      if (passed) ps.finalPassed = true;
      headline = passed ? 'Abschlusstest bestanden!' : 'Abschlusstest nicht bestanden';
      note = passed ? 'Die ganze Liste sitzt.' : 'Du brauchst 80 % richtig.';
      medal = 'gold';
    }
    if (!passed) medal = 'miss';
    await db.put('path', ps);
    S.path.set(X.listId, ps);
  }
  const st = streakNow();
  const mm = Math.floor(secs / 60), ss = String(secs % 60).padStart(2, '0');
  X.summary = { wrongWords };
  exEl.innerHTML = `<div class="ex-inner summary">
    <div class="medal ${medal === 'gold' ? 'gold' : medal === 'miss' ? 'miss' : ''}">${medal === 'gold' ? I.trophy : medal === 'miss' ? I.lock.replace('fill="currentColor"', 'fill="none"') : I.check}</div>
    <h1>${headline}</h1>${note ? `<p class="muted" style="margin-top:6px">${note}</p>` : ''}
    <div class="sum-stats"><div><strong>${score} %</strong><span>Treffer</span></div>
      <div><strong>${mm}:${ss}</strong><span>Dauer</span></div>
      <div><strong>${st.current}</strong><span>${st.todayDone ? (st.current === 1 ? 'Tag Streak' : 'Tage Streak') : `Streak, heute ${st.todayCount}/${STREAK_MIN}`}</span></div></div>
    ${wrongWords.length ? `<div class="mistakes panel"><h3>Fehlerwörter</h3><ul>${wrongWords.map((t) => `<li><strong>${esc(t.word.fr)}</strong> <span class="muted">${esc(t.word.de.join(', '))}</span></li>`).join('')}</ul>
      <button class="btn wide" style="margin-top:16px" data-ex="redo">Fehlerwörter üben</button></div>` : '<p class="muted">Keine Fehler. Stark!</p>'}
    <div class="ex-actions" style="margin-top:20px"><button class="btn ${wrongWords.length ? 'ghost' : ''} wide" data-ex="done">Fertig</button></div></div>`;
  exEl.scrollTop = 0;
}

function redoMistakes() {
  const tasks = shuffle(X.summary.wrongWords).map((t) => ({ type: 'type', word: t.word, ans: t.type === 'type' || t.type === 'sentence' ? t.ans : t.type === 'card' ? (t.from === 'fr' ? 'de' : 'fr') : 'fr' }));
  startSession({ title: 'Fehlerwörter', tasks, kind: 'free' });
}

function flipCard() {
  const task = X.tasks[X.i];
  const f = $('#flip', exEl);
  if (f.classList.contains('flipped')) return;
  f.classList.add('flipped');
  $('#card-say', exEl).innerHTML = speakBtn(task.word.fr);
  $('#card-actions', exEl).innerHTML = `<div class="btn-pair"><button class="btn red" data-ex="card" data-ok="0">Nicht gewusst</button>
    <button class="btn green" data-ex="card" data-ok="1">Gewusst</button></div>`;
}

function insertChar(ch) {
  const inp = $('#answer', exEl);
  if (!inp || inp.readOnly) return;
  const c = X.shift ? ch.toUpperCase() : ch;
  const s = inp.selectionStart ?? inp.value.length, e = inp.selectionEnd ?? inp.value.length;
  inp.value = inp.value.slice(0, s) + c + inp.value.slice(e);
  inp.setSelectionRange(s + c.length, s + c.length);
  if (X.shift) { X.shift = false; exEl.querySelectorAll('.chars [data-char]').forEach((b) => { b.textContent = b.dataset.char; }); exEl.querySelector('[data-ex="shift"]')?.setAttribute('aria-pressed', 'false'); }
  inp.focus();
}

// Fokus im Eingabefeld behalten, wenn Sonderzeichen getippt werden
exEl.addEventListener('pointerdown', (e) => { if (e.target.closest('.chars button')) e.preventDefault(); });
exEl.addEventListener('mousedown', (e) => { if (e.target.closest('.chars button')) e.preventDefault(); });

exEl.addEventListener('click', async (e) => {
  const say = e.target.closest('[data-say]');
  if (say) { if (!speak(say.dataset.say)) noVoice(); return; }
  const ch = e.target.closest('[data-char]');
  if (ch) { insertChar(ch.dataset.char); return; }
  if (e.target.closest('#flip')) { flipCard(); return; }
  const b = e.target.closest('[data-ex]');
  if (!b || !X) return;
  const a = b.dataset.ex;
  if (a === 'quit') {
    if (X.results.length && !X.summary && !(await confirmSheet({ title: 'Übung beenden?', text: 'Bisherige Antworten sind gespeichert. Der Fortschritt dieser Station zählt nur, wenn du sie zu Ende machst.', ok: 'Beenden' }))) return;
    endSessionUI();
  } else if (a === 'check') doCheck();
  else if (a === 'dunno') doCheck(true);
  else if (a === 'next') { b.disabled = true; await nextTask(); }
  else if (a === 'override') { X.pending.correct = true; showCheckFeedback(); }
  else if (a === 'flip') flipCard();
  else if (a === 'card') { b.disabled = true; await commit(b.dataset.ok === '1'); X.i++; X.i >= X.tasks.length ? await finishSession() : renderTask(); }
  else if (a === 'reveal') revealSentence();
  else if (a === 'self') { b.disabled = true; await commit(b.dataset.ok === '1'); X.i++; X.i >= X.tasks.length ? await finishSession() : renderTask(); }
  else if (a === 'shift') {
    X.shift = !X.shift; b.setAttribute('aria-pressed', X.shift);
    exEl.querySelectorAll('.chars [data-char]').forEach((c) => { c.textContent = X.shift ? c.dataset.char.toUpperCase() : c.dataset.char; });
    $('#answer', exEl)?.focus();
  } else if (a === 'redo') redoMistakes();
  else if (a === 'done') endSessionUI();
});

exEl.addEventListener('keydown', (e) => {
  if (!X || e.key !== 'Enter' || e.isComposing) return;
  const task = X.tasks[X.i];
  if (X.summary) return;
  if (e.target.id === 'answer') {
    e.preventDefault();
    if (X.pending) nextTask();
    else if (task.type === 'sentence') { if (!$('#answer', exEl).readOnly) revealSentence(); }
    else doCheck();
  }
});
document.addEventListener('keydown', (e) => {
  if (!X || e.key !== 'Enter' || e.target.id === 'answer' || e.target.closest('button')) return;
  if (X.pending) { e.preventDefault(); nextTask(); }
});

let voiceWarned = false;
function noVoice() {
  toast(voiceWarned ? 'Keine französische Stimme gefunden.'
    : 'Keine französische Stimme gefunden. Auf dem iPad: Einstellungen › Bedienungshilfen › Gesprochene Inhalte › Stimmen › Französisch.');
  voiceWarned = true;
}

/* ================= Klicks in der Hauptansicht ================= */
$('#view').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  const a = b.dataset.action;
  const id = Number(b.dataset.id);
  const p = S.prefs;
  switch (a) {
    case 'import': S.tab = 'listen'; S.detailId = null; S.importState = { text: '' }; render(); break;
    case 'sample': loadSample(); break;
    case 'station': openStation(Number(b.dataset.i)); break;
    case 'switch-list': switchList(); break;
    case 'final': openFinal(); break;
    case 'open-list': S.tab = 'listen'; S.detailId = id; S.importState = null; render(); window.scrollTo(0, 0); break;
    case 'back-lists': S.detailId = null; S.importState = null; render(); break;
    case 'new-list': {
      const name = await promptSheet({ title: 'Neue Liste', label: 'Name', ok: 'Anlegen' });
      if (!name) return;
      if (S.lists.some((l) => l.name.toLowerCase() === name.toLowerCase())) { toast('Eine Liste mit diesem Namen gibt es schon.'); return; }
      const nid = await db.put('lists', { name, created: Date.now(), unsicher: [] });
      db.requestPersistence();
      await load(); S.detailId = nid; render(); break;
    }
    case 'rename-list': {
      const l = listById(S.detailId);
      const name = await promptSheet({ title: 'Liste umbenennen', label: 'Neuer Name', value: l.name, ok: 'Umbenennen' });
      if (!name || name === l.name) return;
      if (S.lists.some((x) => x.id !== l.id && x.name.toLowerCase() === name.toLowerCase())) { toast('Eine Liste mit diesem Namen gibt es schon.'); return; }
      await db.put('lists', { ...(await db.get('lists', l.id)), name });
      await load(); render(); toast('Umbenannt'); break;
    }
    case 'delete-list': {
      const l = listById(S.detailId);
      const n = wordsOf(l.id).length;
      if (!(await confirmSheet({ title: `„${l.name}“ löschen?`, text: `Die Liste mit ${plural(n, 'Vokabel', 'Vokabeln')} und dem ganzen Lernstand wird gelöscht. Das lässt sich nur mit einem Backup rückgängig machen.`, ok: 'Liste löschen', danger: true }))) return;
      await db.deleteList(l.id); S.detailId = null; await load(); render(); toast('Liste gelöscht'); break;
    }
    case 'todo-done': {
      const l = await db.get('lists', S.detailId);
      l.unsicher.splice(Number(b.dataset.i), 1);
      await db.put('lists', l); await load(); render(); break;
    }
    case 'add-word': openWordEditor(null, S.detailId); break;
    case 'edit-word': openWordEditor(S.words.find((w) => w.id === id)); break;
    case 'imp-file': $('#imp-file').click(); break;
    case 'imp-check': runImportCheck($('#imp-text').value); break;
    case 'imp-back': S.importState.preview = null; render(); break;
    case 'imp-save': b.disabled = true; await saveImport(); break;
    case 'backup': exportBackup(); break;
    case 'restore': {
      const inp = document.createElement('input');
      inp.type = 'file'; inp.accept = '.json,application/json';
      inp.onchange = () => inp.files[0] && restoreBackup(inp.files[0]);
      inp.click(); break;
    }
    case 'src-due': p.source = 'due'; savePrefs(); render(); break;
    case 'src-list':
      if (p.source !== 'lists') { p.source = 'lists'; p.lists = []; }
      p.lists = p.lists.includes(id) ? p.lists.filter((x) => x !== id) : [...p.lists, id];
      if (!p.lists.length) p.source = 'due';
      savePrefs(); render(); break;
    case 'mode': p.mode = b.dataset.id; savePrefs(); render(); break;
    case 'dir': p.dir = b.dataset.id; savePrefs(); render(); break;
    case 'count': p.count = Number(b.dataset.id); savePrefs(); render(); break;
    case 'practice-start': startPractice(); break;
    case 'bar': { const t = $('#bar-tip'); if (t) t.textContent = b.dataset.tip; break; }
  }
});

$('#view').addEventListener('change', async (e) => {
  if (e.target.id === 'imp-file' && e.target.files[0]) {
    const text = await e.target.files[0].text();
    runImportCheck(text);
  }
  if (e.target.dataset.action === 'imp-toggle') {
    const l = S.importState.preview.lists[Number(e.target.dataset.l)];
    l.entries[Number(e.target.dataset.e)].include = e.target.checked;
    const total = S.importState.preview.lists.reduce((n, x) => n + x.entries.filter((en) => en.include).length, 0);
    const btn = $('[data-action="imp-save"]');
    btn.textContent = `${plural(total, 'Vokabel', 'Vokabeln')} speichern`;
    btn.disabled = !total && !S.importState.preview.lists.some((x) => x.unsicher.length);
  }
});
$('#view').addEventListener('input', (e) => { if (e.target.id === 'imp-text' && S.importState) S.importState.text = e.target.value; });

async function afterRender() {
  const info = $('#persist-info');
  if (info) {
    const ok = await db.isPersisted();
    info.textContent = ok === true
      ? 'Deine Daten sind dauerhaft auf diesem Gerät gespeichert.'
      : 'Der Browser garantiert keine dauerhafte Speicherung. Mach regelmäßig ein Backup.';
  }
}

/* ================= Start ================= */
async function init() {
  try {
    await db.openDB();
    await load();
  } catch (e) {
    $('#view').innerHTML = `<div class="empty"><h1>Daten konnten nicht geladen werden</h1><p>${esc(e?.message || e)}</p></div>`;
    return;
  }
  render();
  db.requestPersistence();

  if ('serviceWorker' in navigator) {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('./sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) return;
      toast('Neue Version installiert.', { label: 'Neu laden', run: () => { if (!X) location.reload(); } });
    });
  }
  // Beim Tageswechsel (App bleibt offen) neu zeichnen
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !X) render(); });
}

init();
