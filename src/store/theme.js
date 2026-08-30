// Светлое, тёмное или как в системе. Порт AppearanceStore.swift.
//
// В iOS приложение было прибито к .light, потому что макет рисовали на белой
// бумаге, и ничто в нём от этого не зависело: каждая поверхность — либо
// семантическая роль, либо стекло. Здесь ровно так же: палитра описана
// токенами, тёмная переопределяет только их.

import { createStore, readLocal, writeLocal } from '../lib/store.js';
import { L } from '../i18n/index.js';

const KEY = 'app.appearance';

export const APPEARANCES = ['system', 'light', 'dark'];

export function appearanceLabel(appearance) {
  switch (appearance) {
    case 'system': return L('Как в системе');
    case 'light': return L('Светлое');
    default: return L('Тёмное');
  }
}

const stored = readLocal(KEY);

export const themeStore = createStore(
  {
    // По умолчанию следует системе, а не светлой теме. Тот, кто держит телефон
    // тёмным, уже ответил на этот вопрос однажды.
    appearance: APPEARANCES.includes(stored) ? stored : 'system',
  },
  (state) => {
    writeLocal(KEY, state.appearance);
    apply(state.appearance);
  },
);

function apply(appearance) {
  const root = document.documentElement;
  if (appearance === 'system') delete root.dataset.theme;
  else root.dataset.theme = appearance;
  syncStatusBar();
}

/** Цвет строки состояния в standalone-режиме: браузер красит её сам по
 *  meta[name=theme-color], но выбор «всегда тёмное» на светлом телефоне он не
 *  видит — приходится досказать. */
function syncStatusBar() {
  const color = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  if (!color) return;
  let meta = document.querySelector('meta[name="theme-color"]:not([media])');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  meta.content = color;
}

export function initTheme() {
  apply(themeStore.get().appearance);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncStatusBar);
}
