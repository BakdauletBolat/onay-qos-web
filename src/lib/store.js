// Внешний стор на useSyncExternalStore — прямая замена @Observable-синглтонов
// из iOS-версии (LanguageStore.shared, AppearanceStore.shared, UserGoalStore).
//
// Там объект живёт вне вью-дерева, а SwiftUI подписывается на чтение его
// свойств; здесь ровно то же самое, только подписка явная. Библиотека не нужна:
// весь механизм — 30 строк, а zustand делает то же самое ценой зависимости.

import { useSyncExternalStore } from 'react';

/**
 * @param initial начальное состояние (объект)
 * @param persist необязательный колбэк, вызываемый после каждой записи —
 *        сюда вешается сохранение в localStorage, как `didSet` в Swift.
 */
export function createStore(initial, persist) {
  let state = initial;
  const listeners = new Set();

  const get = () => state;

  const set = (patch) => {
    const next = typeof patch === 'function' ? patch(state) : patch;
    let changed = false;
    for (const key in next) {
      if (!Object.is(state[key], next[key])) { changed = true; break; }
    }
    if (!changed) return;
    state = { ...state, ...next };
    persist?.(state);
    for (const listener of listeners) listener();
  };

  const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  /**
   * Селектор обязан возвращать примитив или стабильную ссылку: React сравнивает
   * результат через Object.is, и селектор, собирающий новый объект на каждом
   * вызове, зациклит рендер. По умолчанию отдаётся само состояние — оно
   * стабильно, пока его не поменяли.
   */
  const use = (selector = identity) =>
    useSyncExternalStore(subscribe, () => selector(state), () => selector(state));

  return { get, set, subscribe, use };
}

const identity = (state) => state;

/** Чтение localStorage, которое не падает в приватном режиме Safari. */
export function readLocal(key, fallback = null) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch {
    return fallback;
  }
}

export function writeLocal(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Приватный режим или переполненная квота: настройка не переживёт
    // перезагрузку, но приложение работать не перестанет.
  }
}
