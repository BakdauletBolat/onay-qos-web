// Постоянная личность устройства для бэкенда — UUID, который go-tracker-ai
// принимает как есть (см. UserAuth в internal/httpapi/middleware_user.go).
//
// В отличие от iOS, где UserDefaults живут ровно столько же, сколько
// приложение, в вебе localStorage вычищается легко: приватный режим, «очистить
// данные сайта», ITP. Потеря UUID рвёт связь с серверным черновиком, поэтому
// он лежит в двух местах сразу и восстанавливается из того, что уцелело.

import { readLocal, writeLocal } from './store.js';
import { uuid } from './uuid.js';
import { kvGet, kvSet } from '../db/idb.js';

const KEY = 'userID';

let current = readLocal(KEY);

/** Синхронное чтение — годится сразу после reconcile(). */
export function userID() {
  if (!current) {
    current = uuid();
    writeLocal(KEY, current);
  }
  return current;
}

/**
 * Сводит localStorage и IndexedDB к одному значению. Вызывается один раз на
 * старте, до первого запроса к API: если localStorage почистили, а база цела —
 * личность возвращается из базы вместе с дневником.
 */
export async function reconcileIdentity() {
  let stored = null;
  try {
    stored = await kvGet(KEY);
  } catch {
    // База недоступна — работаем на одном localStorage.
  }
  if (stored && !current) {
    current = stored;
    writeLocal(KEY, stored);
    return current;
  }
  const id = userID();
  if (stored !== id) {
    try {
      await kvSet(KEY, id);
    } catch {
      // Не записалось — не повод не работать.
    }
  }
  return id;
}
