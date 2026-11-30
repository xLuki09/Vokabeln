// IndexedDB-Speicher. Alle Daten bleiben auf dem Gerät.
const DB_NAME = 'vokabeltrainer';
const DB_VERSION = 1;
export const STORES = ['lists', 'words', 'progress', 'activity', 'path', 'meta'];

let dbp = null;

export function openDB() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      // Nur anlegen, nie löschen: Updates dürfen keine Daten verlieren.
      if (!db.objectStoreNames.contains('lists')) db.createObjectStore('lists', { keyPath: 'id', autoIncrement: true });
      if (!db.objectStoreNames.contains('words')) {
        const s = db.createObjectStore('words', { keyPath: 'id', autoIncrement: true });
        s.createIndex('listId', 'listId');
      }
      if (!db.objectStoreNames.contains('progress')) db.createObjectStore('progress', { keyPath: 'wordId' });
      if (!db.objectStoreNames.contains('activity')) db.createObjectStore('activity', { keyPath: 'day' });
      if (!db.objectStoreNames.contains('path')) db.createObjectStore('path', { keyPath: 'listId' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Die Datenbank ist in einem anderen Tab geöffnet. Bitte andere Tabs schließen.'));
  });
  return dbp;
}

function p(req) {
  return new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
}

function done(tx) {
  return new Promise((res, rej) => {
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error || new Error('Speichern abgebrochen'));
  });
}

export async function all(store) {
  const db = await openDB();
  return p(db.transaction(store).objectStore(store).getAll());
}

export async function get(store, key) {
  const db = await openDB();
  return p(db.transaction(store).objectStore(store).get(key));
}

export async function put(store, value) {
  const db = await openDB();
  const tx = db.transaction(store, 'readwrite');
  const r = p(tx.objectStore(store).put(value));
  await done(tx);
  return r;
}

export async function del(store, key) {
  const db = await openDB();
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).delete(key);
  return done(tx);
}

// Mehrere Änderungen in einer Transaktion: fn(stores) bekommt {name: objectStore}
export async function batch(storeNames, fn) {
  const db = await openDB();
  const tx = db.transaction(storeNames, 'readwrite');
  const s = Object.fromEntries(storeNames.map((n) => [n, tx.objectStore(n)]));
  const out = fn(s);
  await done(tx);
  return out;
}

export async function wordsOfList(listId) {
  const db = await openDB();
  return p(db.transaction('words').objectStore('words').index('listId').getAll(listId));
}

export async function deleteList(listId) {
  const words = await wordsOfList(listId);
  await batch(['lists', 'words', 'progress', 'path'], (s) => {
    s.lists.delete(listId);
    s.path.delete(listId);
    for (const w of words) { s.words.delete(w.id); s.progress.delete(w.id); }
  });
}

export async function deleteWord(wordId) {
  await batch(['words', 'progress'], (s) => { s.words.delete(wordId); s.progress.delete(wordId); });
}

// Fügt Wörter hinzu; gibt die neuen IDs zurück
export async function addWords(words) {
  const db = await openDB();
  const tx = db.transaction('words', 'readwrite');
  const st = tx.objectStore('words');
  const ids = await Promise.all(words.map((w) => p(st.add(w))));
  await done(tx);
  return ids;
}

export async function exportAll() {
  const data = {};
  for (const s of STORES) data[s] = await all(s);
  return data;
}

export async function replaceAll(data) {
  await batch(STORES, (s) => {
    for (const n of STORES) {
      s[n].clear();
      for (const row of data[n] || []) s[n].put(row);
    }
  });
}

export async function requestPersistence() {
  if (!navigator.storage || !navigator.storage.persist) return null;
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch { return null; }
}

export async function isPersisted() {
  try { return navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null; }
  catch { return null; }
}
