// Минимальная обёртка над IndexedDB. Библиотеки нет намеренно: нужны ровно
// getAll / put / delete по трём хранилищам, а idb или dexie принесут API для
// запросов, которых здесь не будет.
//
// Запросов не будет потому, что весь дневник держится в памяти (см.
// store/meals.js): SwiftData в оригинале делает то же самое — TodayView
// буквально фильтрует allMeals в памяти, — а год еды это пара мегабайт.
// IndexedDB здесь долговременное зеркало, а не база, к которой ходят.

const DB_NAME = 'onayqos';
const DB_VERSION = 1;

export const MEALS = 'meals';
export const FAVORITES = 'favorites';
export const KV = 'kv';

let dbPromise = null;

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    let request;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (error) {
      // Приватный режим в некоторых браузерах бросает прямо здесь.
      reject(error);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(MEALS)) db.createObjectStore(MEALS, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(FAVORITES)) db.createObjectStore(FAVORITES, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(KV)) db.createObjectStore(KV, { keyPath: 'key' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('IndexedDB заблокирована другой вкладкой'));
  });
  return dbPromise;
}

function run(storeName, mode, work) {
  return open().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const result = work(store);
        tx.oncomplete = () => resolve(result?.result ?? result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
  );
}

export const getAll = (store) => run(store, 'readonly', (s) => s.getAll());
export const put = (store, value) => run(store, 'readwrite', (s) => s.put(value));
export const remove = (store, id) => run(store, 'readwrite', (s) => s.delete(id));

export const putMany = (store, values) =>
  run(store, 'readwrite', (s) => {
    for (const value of values) s.put(value);
  });

export const kvGet = (key) => run(KV, 'readonly', (s) => s.get(key)).then((row) => row?.value ?? null);
export const kvSet = (key, value) => run(KV, 'readwrite', (s) => s.put({ key, value }));

/** Просит браузер не вычищать данные при нехватке места. Дневник — единственная
 *  копия, и в вебе стереть её проще, чем на iOS. */
export async function requestPersistence() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      return await navigator.storage.persist();
    }
    return await navigator.storage?.persisted?.();
  } catch {
    return false;
  }
}
