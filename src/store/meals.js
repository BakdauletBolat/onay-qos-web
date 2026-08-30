// Дневник и сохранённые блюда. Замена SwiftData из LoggedMeal.swift и
// FavoriteMeal.swift.
//
// Источник истины — массив в памяти, IndexedDB держит долговременную копию.
// Это не упрощение, а то же, что делал оригинал: @Query поднимал всю таблицу,
// а TodayView фильтровал её в памяти. Взамен любое чтение — синхронная операция
// над массивом, без промежуточного состояния «данные ещё едут» на каждый экран.
//
// Бэкенд приёмы пищи не хранит вообще (см. go-tracker-ai/internal/meals) — он
// считает КБЖУ на confirm и забывает. Это устройство и есть источник истины.

import { createStore } from '../lib/store.js';
import { uuid } from '../lib/uuid.js';
import * as idb from '../db/idb.js';
import { startOfDay, slotForHour, slotLabel } from '../lib/mealDate.js';

export const mealsStore = createStore({
  meals: [],      // по loggedAt, от новых к старым
  favorites: [],  // по lastUsedAt, от новых к старым
  ready: false,
  // Непустая, когда запись в IndexedDB не прошла: дневник в памяти цел, но
  // перезагрузку не переживёт, и об этом надо сказать вслух.
  storageError: null,
});

const byLoggedAt = (a, b) => b.loggedAt - a.loggedAt;
const byLastUsed = (a, b) => b.lastUsedAt - a.lastUsedAt;

export async function loadAll() {
  try {
    const [meals, favorites] = await Promise.all([
      idb.getAll(idb.MEALS),
      idb.getAll(idb.FAVORITES),
    ]);
    mealsStore.set({
      meals: meals.sort(byLoggedAt),
      favorites: favorites.sort(byLastUsed),
      ready: true,
    });
  } catch (error) {
    // Приватный режим или заблокированная база: приложение работает как
    // сессия, и «Данные» в разделе «Я» это покажут.
    mealsStore.set({ ready: true, storageError: error?.message ?? String(error) });
  }
}

function persist(work) {
  work().catch((error) => {
    mealsStore.set({ storageError: error?.message ?? String(error) });
  });
}

// MARK: - Приёмы пищи

export function addMeal(meal) {
  mealsStore.set((state) => ({ meals: [meal, ...state.meals].sort(byLoggedAt) }));
  persist(() => idb.put(idb.MEALS, meal));
  return meal;
}

export function deleteMeal(id) {
  mealsStore.set((state) => ({ meals: state.meals.filter((meal) => meal.id !== id) }));
  persist(() => idb.remove(idb.MEALS, id));
}

/** Строит приём пищи прямо из ответа confirm — итоги уже посчитаны на сервере,
 *  пересчитывать нечего.
 *
 *  `date` перекрывает серверный logged_at (который всегда «сейчас», момент
 *  вызова) для приёма пищи, вписываемого задним числом. Больше ничего не
 *  меняется: день, в который он попадёт, — это целиком одно это поле. */
export function mealFromChat(dto, date = null) {
  return {
    id: uuid(),
    title: dto.title ?? '',
    sourceText: dto.source_text ?? '',
    loggedAt: date ? date.getTime() : Date.parse(dto.logged_at),
    totals: nutrition(dto.totals),
    items: (dto.items ?? []).map((item) => ({
      groupName: item.group_name ?? '',
      name: item.name,
      brand: item.brand ?? '',
      grams: item.grams,
      per100: nutrition(item.per100),
      estimated: !!item.estimated,
      productID: item.product_id ?? null,
    })),
  };
}

const nutrition = (source) => ({
  kcal: source?.kcal ?? 0,
  protein: source?.protein ?? 0,
  fat: source?.fat ?? 0,
  carbs: source?.carbs ?? 0,
});

/** Что ставить в строку: имя приёма пищи, с откатом на слот времени суток для
 *  записей, сделанных до того, как бэкенд начал их называть. */
export function displayTitle(meal) {
  return meal.title || slotLabel(slotForHour(new Date(meal.loggedAt).getHours()));
}

// Доля позиции в приёме пищи, масштабированная из снимка на 100 г —
// повторяет meals.Scale в go-tracker-ai.
export const itemKcal = (item) => (item.per100.kcal * item.grams) / 100;
export const itemProtein = (item) => (item.per100.protein * item.grams) / 100;
export const itemFat = (item) => (item.per100.fat * item.grams) / 100;
export const itemCarbs = (item) => (item.per100.carbs * item.grams) / 100;

// MARK: - Избранное

/** Сопоставление по названию, а не по идентичности: записав «Овсянка и кофе»
 *  ещё раз, получаешь другой приём пищи, и было бы странно, если бы сердечко
 *  опустело на блюде, которое человек явно уже сохранил. */
export function savedFavorite(favorites, meal) {
  const title = displayTitle(meal).toLocaleLowerCase();
  return favorites.find((favorite) => favorite.title.toLocaleLowerCase() === title) ?? null;
}

/** Сохраняет записанный приём пищи на потом, копируя позиции: правка или
 *  удаление оригинала оставит избранное нетронутым. */
export function favoriteFromMeal(meal) {
  const now = Date.now();
  return {
    id: uuid(),
    title: displayTitle(meal),
    sourceText: meal.sourceText,
    savedAt: now,
    lastUsedAt: now,
    items: meal.items.map((item) => ({ ...item, per100: { ...item.per100 } })),
  };
}

export function toggleFavorite(meal) {
  const { favorites } = mealsStore.get();
  const saved = savedFavorite(favorites, meal);
  if (saved) {
    deleteFavorite(saved.id);
    return false;
  }
  const favorite = favoriteFromMeal(meal);
  mealsStore.set((state) => ({ favorites: [favorite, ...state.favorites].sort(byLastUsed) }));
  persist(() => idb.put(idb.FAVORITES, favorite));
  return true;
}

export function deleteFavorite(id) {
  mealsStore.set((state) => ({ favorites: state.favorites.filter((f) => f.id !== id) }));
  persist(() => idb.remove(idb.FAVORITES, id));
}

/** Записывает сохранённое блюдо снова — сейчас или на выбранный день и слот.
 *  Избранное держит собственную копию каждой позиции, поэтому новая запись с
 *  этого момента от него независима. */
export function logFavorite(favorite, date = new Date()) {
  const totals = favoriteTotals(favorite);
  const meal = {
    id: uuid(),
    title: favorite.title,
    sourceText: favorite.sourceText,
    loggedAt: date.getTime(),
    totals,
    items: favorite.items.map((item) => ({ ...item, per100: { ...item.per100 } })),
  };
  addMeal(meal);
  touchFavorite(favorite.id);
  return meal;
}

/** Поднимает блюдо наверх списка: сверху должно быть то, что записал бы прямо
 *  сейчас, а не алфавитная полка. */
export function touchFavorite(id) {
  const now = Date.now();
  let updated = null;
  mealsStore.set((state) => ({
    favorites: state.favorites
      .map((favorite) => (favorite.id === id ? (updated = { ...favorite, lastUsedAt: now }) : favorite))
      .sort(byLastUsed),
  }));
  if (updated) persist(() => idb.put(idb.FAVORITES, updated));
}

/** Итоги избранного выводятся, а не хранятся: позиции — это правда, а
 *  закэшированная сумма может только с ними разойтись. */
export function favoriteTotals(favorite) {
  return favorite.items.reduce(
    (totals, item) => ({
      kcal: totals.kcal + itemKcal(item),
      protein: totals.protein + itemProtein(item),
      fat: totals.fat + itemFat(item),
      carbs: totals.carbs + itemCarbs(item),
    }),
    { kcal: 0, protein: 0, fat: 0, carbs: 0 },
  );
}

/** Позиции, разбитые по блюдам, в порядке появления — зеркалит группы
 *  черновика, чтобы сохранённое блюдо читалось ровно как карточка, из которой
 *  его записали. */
export function groupItems(items) {
  const order = [];
  const byName = new Map();
  for (const item of items) {
    if (!byName.has(item.groupName)) {
      order.push(item.groupName);
      byName.set(item.groupName, []);
    }
    byName.get(item.groupName).push(item);
  }
  return order.map((name) => ({ name, items: byName.get(name) }));
}

// MARK: - Выборки

export const sumTotals = (meals) =>
  meals.reduce(
    (totals, meal) => ({
      kcal: totals.kcal + meal.totals.kcal,
      protein: totals.protein + meal.totals.protein,
      fat: totals.fat + meal.totals.fat,
      carbs: totals.carbs + meal.totals.carbs,
    }),
    { kcal: 0, protein: 0, fat: 0, carbs: 0 },
  );

/** Приёмы пищи одного дня. Массив отсортирован от новых к старым, а будущие
 *  дни записывать некуда, поэтому сегодняшние лежат префиксом — до первого
 *  промаха, а не через полный проход. */
export function mealsForDay(meals, date) {
  const start = startOfDay(date).getTime();
  const end = start + 86400000;
  const found = [];
  for (const meal of meals) {
    if (meal.loggedAt >= end) continue;
    if (meal.loggedAt < start) break;
    found.push(meal);
  }
  return found;
}

/** Дневник, сгруппированный по дням. */
export function dayGroups(meals) {
  const days = [];
  let current = null;
  for (const meal of meals) {
    const day = startOfDay(new Date(meal.loggedAt)).getTime();
    if (!current || current.day !== day) {
      current = { day, date: new Date(day), meals: [] };
      days.push(current);
    }
    current.meals.push(meal);
  }
  return days;
}
