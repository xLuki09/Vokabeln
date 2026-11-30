// Import: Codeblöcke entfernen, mehrere JSON-Blöcke lesen, prüfen, zusammenführen.
import { basic } from './check.js';

export function dupKey(fr) {
  return basic(fr).toLowerCase();
}

function stripFences(text) {
  return String(text ?? '')
    .replace(/^﻿/, '')
    .replace(/^[ \t]*(```|~~~)[^\n]*$/gm, '');
}

// Findet aufeinanderfolgende JSON-Objekte { ... } im Text.
export function extractBlocks(text) {
  const src = stripFences(text);
  const blocks = [];
  const errors = [];
  let outside = '';
  const trimmed = src.trim();

  // Auch ein JSON-Array aus mehreren Blöcken annehmen
  if (trimmed.startsWith('[')) {
    try {
      const arr = JSON.parse(trimmed);
      if (Array.isArray(arr)) {
        arr.forEach((o) => blocks.push({ text: JSON.stringify(o), value: o }));
        return { blocks, errors, outside: '' };
      }
    } catch { /* unten normal weiter */ }
  }

  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch !== '{') { outside += ch; i++; continue; }
    let depth = 0, inStr = false, esc = false, j = i;
    for (; j < src.length; j++) {
      const c = src[j];
      if (inStr) {
        if (esc) esc = false;
        else if (c === '\\') esc = true;
        else if (c === '"') inStr = false;
      } else if (c === '"') inStr = true;
      else if (c === '{') depth++;
      else if (c === '}') { depth--; if (depth === 0) break; }
    }
    if (depth !== 0) {
      errors.push(`Block ${blocks.length + 1} ist unvollständig: Eine schließende Klammer „}“ fehlt. Wurde der Text ganz kopiert?`);
      break;
    }
    blocks.push({ text: src.slice(i, j + 1) });
    i = j + 1;
  }
  return { blocks, errors, outside: outside.trim() };
}

function lineOf(text, pos) {
  return text.slice(0, pos).split('\n').length;
}

function parseBlock(b, n) {
  if (b.value !== undefined) return { value: b.value };
  try {
    return { value: JSON.parse(b.text) };
  } catch (e) {
    // Häufiger Fehler aus KI-Ausgaben: Komma vor } oder ]
    const fixed = removeTrailingCommas(b.text);
    if (fixed !== b.text) {
      try {
        return { value: JSON.parse(fixed), warning: `Block ${n}: Überzählige Kommas wurden ignoriert.` };
      } catch { /* Fehler unten melden */ }
    }
    const m = /position (\d+)/i.exec(e.message) || /column (\d+)/i.exec(e.message);
    const where = m ? ` (ungefähr Zeile ${lineOf(b.text, Number(m[1]))})` : '';
    let tip = 'Prüfe Kommas zwischen den Einträgen und Anführungszeichen um jeden Text.';
    if (/[“”„]/.test(b.text)) tip = 'Der Text enthält typografische Anführungszeichen („ “). JSON braucht gerade Anführungszeichen (").';
    return { error: `Block ${n} ist kein gültiges JSON${where}. ${tip}` };
  }
}

function removeTrailingCommas(t) {
  let out = '', inStr = false, esc = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (inStr) {
      out += c;
      if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') { inStr = true; out += c; continue; }
    if (c === ',') {
      let k = i + 1;
      while (k < t.length && /\s/.test(t[k])) k++;
      if (t[k] === '}' || t[k] === ']') continue;
    }
    out += c;
  }
  return out;
}

const str = (v) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim());
const strList = (v) => {
  if (Array.isArray(v)) return v.map(str).filter(Boolean);
  if (typeof v === 'string' && v.trim()) return [v.trim()];
  return [];
};

// Eine Vokabel prüfen und vereinheitlichen. Gibt {word, errors, warnings} zurück.
export function normalizeWord(raw) {
  const errors = [], warnings = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { word: null, errors: ['ist kein Objekt { … }'], warnings };
  }
  const fr = str(raw.fr);
  const de = strList(raw.de);
  if (!fr) errors.push('französisches Wort („fr“) fehlt');
  if (!de.length) errors.push('deutsche Übersetzung („de“) fehlt');

  let genus = raw.genus ?? null;
  if (typeof genus === 'string') genus = genus.trim().toLowerCase() || null;
  if (genus !== null && genus !== 'm' && genus !== 'f') {
    warnings.push(`Genus „${raw.genus}“ ist unbekannt (erlaubt: "m", "f" oder null) und wurde entfernt`);
    genus = null;
  }

  const satz_fr = str(raw.satz_fr);
  const satz_de = str(raw.satz_de);
  let luecke = str(raw.luecke);
  let satz_quelle = str(raw.satz_quelle).toLowerCase();
  if (satz_quelle && satz_quelle !== 'buch' && satz_quelle !== 'ki') {
    warnings.push(`Satzquelle „${raw.satz_quelle}“ ist unbekannt (erlaubt: "buch" oder "ki")`);
    satz_quelle = '';
  }
  if (satz_fr && !satz_de) warnings.push('deutscher Satz fehlt, „Satz übersetzen“ geht nur Richtung Französisch → Deutsch nicht');
  if (luecke && !satz_fr) { warnings.push('Lücke ohne französischen Satz'); }
  else if (luecke && !basic(satz_fr).includes(basic(luecke))) {
    warnings.push(`Lücke „${luecke}“ kommt im Satz nicht vor, Lückentext wird übersprungen`);
  }
  if (satz_fr && !luecke) warnings.push('keine Lücke angegeben, Lückentext wird übersprungen');

  return {
    word: errors.length ? null : {
      fr, genus,
      fr_alternativen: strList(raw.fr_alternativen),
      de, satz_fr, satz_de, satz_quelle, luecke,
      hinweis: str(raw.hinweis),
    },
    errors, warnings,
  };
}

/**
 * Liest den ganzen Importtext.
 * Rückgabe: { lists: [{name, entries:[{word, warnings, label}], unsicher:[]}], errors, warnings }
 * Blöcke mit gleichem Listennamen werden zusammengeführt.
 */
export function parseImport(text) {
  const result = { lists: [], errors: [], warnings: [] };
  if (!String(text ?? '').trim()) {
    result.errors.push('Es wurde kein Text eingefügt und keine Datei gewählt.');
    return result;
  }
  const { blocks, errors, outside } = extractBlocks(text);
  result.errors.push(...errors);
  if (!blocks.length && !errors.length) {
    result.errors.push('Keine JSON-Daten gefunden. Der Text muss mit „{“ beginnen.');
    return result;
  }
  if (outside) result.warnings.push('Text außerhalb der JSON-Blöcke wurde ignoriert.');

  const byName = new Map();
  blocks.forEach((b, idx) => {
    const n = idx + 1;
    const parsed = parseBlock(b, n);
    if (parsed.error) { result.errors.push(parsed.error); return; }
    if (parsed.warning) result.warnings.push(parsed.warning);
    const v = parsed.value;
    if (!v || typeof v !== 'object' || Array.isArray(v)) {
      result.errors.push(`Block ${n} hat nicht die erwartete Form { "liste": …, "vokabeln": [ … ] }.`);
      return;
    }
    if (v.version !== undefined && Number(v.version) !== 1) {
      result.warnings.push(`Block ${n}: Version ${v.version} ist unbekannt, es wird versucht, ihn wie Version 1 zu lesen.`);
    }
    const name = str(v.liste);
    if (!name) { result.errors.push(`Block ${n}: Der Listenname („liste“) fehlt.`); return; }
    if (!Array.isArray(v.vokabeln)) {
      result.errors.push(`Block ${n} („${name}“): „vokabeln“ fehlt oder ist keine Liste [ … ].`);
      return;
    }
    const key = name.toLowerCase();
    if (!byName.has(key)) {
      const l = { name, entries: [], unsicher: [] };
      byName.set(key, l);
      result.lists.push(l);
    } else {
      result.warnings.push(`Block ${n} gehört auch zur Liste „${name}“ und wurde zusammengeführt.`);
    }
    const list = byName.get(key);
    v.vokabeln.forEach((raw, k) => {
      const r = normalizeWord(raw);
      const label = `Block ${n}, Vokabel ${k + 1}${raw && raw.fr ? ` („${str(raw.fr)}“)` : ''}`;
      if (r.errors.length) {
        result.errors.push(`${label}: ${r.errors.join(', ')}. Diese Vokabel wird nicht übernommen.`);
        return;
      }
      list.entries.push({ word: r.word, warnings: r.warnings, label });
    });
    list.unsicher.push(...strList(v.unsicher));
  });
  return result;
}

/**
 * Markiert Duplikate gegen vorhandene Wörter und innerhalb des Imports.
 * existing: Map listName(lowercase) -> Set(dupKey)
 */
export function markDuplicates(lists, existing) {
  for (const l of lists) {
    const have = new Set(existing.get(l.name.toLowerCase()) || []);
    const seen = new Set();
    for (const e of l.entries) {
      const k = dupKey(e.word.fr);
      e.duplicate = have.has(k) ? 'existing' : seen.has(k) ? 'import' : null;
      e.include = !e.duplicate;
      seen.add(k);
    }
  }
  return lists;
}
