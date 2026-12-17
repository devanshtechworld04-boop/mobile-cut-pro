const DB_NAME = 'MobileCutProDB';
const DB_VER = 1;

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('drafts')) {
        db.createObjectStore('drafts', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('media')) {
        db.createObjectStore('media', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('webExports')) {
        db.createObjectStore('webExports', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('kv')) {
        db.createObjectStore('kv', { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function txStore(storeName, mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    let result;
    try {
      result = fn(store);
    } catch (err) {
      reject(err);
      return;
    }
    tx.oncomplete = () => resolve(result && result.result !== undefined ? result.result : result);
    tx.onerror = () => reject(tx.error || (result && result.error));
  });
}

export async function saveDraft(draft) {
  const clean = { ...draft, updatedAt: Date.now() };
  await txStore('drafts', 'readwrite', (s) => s.put(clean));
  return clean;
}

export async function listDrafts() {
  const db = await openDB();
  return new Promise((resolve) => {
    const tx = db.transaction('drafts', 'readonly');
    const req = tx.objectStore('drafts').getAll();
    req.onsuccess = () => {
      const arr = Array.isArray(req.result) ? req.result : [];
      arr.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      resolve(arr);
    };
    req.onerror = () => resolve([]);
  });
}

export async function getDraft(id) {
  return txStore('drafts', 'readonly', (s) => s.get(id));
}

export async function deleteDraft(id) {
  return txStore('drafts', 'readwrite', (s) => s.delete(id));
}

export async function saveMediaBlob(id, blob, meta = {}) {
  try {
    await txStore('media', 'readwrite', (s) => s.put({ id, blob, meta, savedAt: Date.now() }));
  } catch (e) {
    console.warn('[storage] media blob save skipped:', e?.message);
  }
}

export async function getMediaBlob(id) {
  try {
    const rec = await txStore('media', 'readonly', (s) => s.get(id));
    return rec ? rec.blob : null;
  } catch {
    return null;
  }
}

export async function saveWebExport(item) {
  return txStore('webExports', 'readwrite', (s) => s.put(item));
}

export async function listWebExports() {
  const db = await openDB();
  return new Promise((resolve) => {
    const tx = db.transaction('webExports', 'readonly');
    const req = tx.objectStore('webExports').getAll();
    req.onsuccess = () => {
      const arr = Array.isArray(req.result) ? req.result : [];
      arr.sort((a, b) => (b.dateAdded || 0) - (a.dateAdded || 0));
      resolve(arr);
    };
    req.onerror = () => resolve([]);
  });
}

export async function deleteWebExport(id) {
  return txStore('webExports', 'readwrite', (s) => s.delete(id));
}

export async function setKV(key, value) {
  return txStore('kv', 'readwrite', (s) => s.put({ key, value }));
}

export async function getKV(key, fallback = null) {
  try {
    const rec = await txStore('kv', 'readonly', (s) => s.get(key));
    return rec ? rec.value : fallback;
  } catch {
    return fallback;
  }
}
