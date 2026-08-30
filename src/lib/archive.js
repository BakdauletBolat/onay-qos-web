// Дневник как файл: каждый записанный приём пищи и каждое сохранённое блюдо в
// JSON, который прочитает что угодно. Порт FoodArchive.swift.
//
// Он существует потому, что это устройство — единственная копия. Бэкенд считает
// КБЖУ на confirm и забывает, восстанавливать не из чего, и потерянный телефон
// означает потерянный год еды, если человек не может забрать данные сам. В вебе
// это острее, чем в iOS: очистка данных сайта уносит всё разом.
//
// Формат намеренно совпадает с iOS-версией по именам полей — включая
// «productID» и «group», — чтобы файл, выгруженный на телефоне, читался здесь и
// наоборот. Отсюда же одна неочевидная деталь: даты пишутся без долей секунды.
// Swift декодирует их стратегией .iso8601, а ISO8601DateFormatter доли секунды
// не принимает, и toISOString() с миллисекундами сломал бы импорт в приложение.

import { mealsStore } from '../store/meals.js';
import * as idb from '../db/idb.js';
import { L } from '../i18n/index.js';

/** Поднимается, когда форма меняется так, что старая сборка её не прочтёт.
 *  Всё, что новее, отвергается, а не понимается наполовину. */
export const CURRENT_VERSION = 1;

const isoSeconds = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');

/** Одна позиция внутри приёма пищи. И записанные, и сохранённые сплющиваются
 *  сюда: они держат одни и те же поля по одной причине, и файл, который писал
 *  бы их по-разному, утверждал бы, что они не похожи. */
const archivedItem = (item) => ({
  brand: item.brand ?? '',
  estimated: !!item.estimated,
  grams: item.grams,
  group: item.groupName ?? '',
  name: item.name,
  per100: {
    carbs: item.per100.carbs,
    fat: item.per100.fat,
    kcal: item.per100.kcal,
    protein: item.per100.protein,
  },
  productID: item.productID ?? null,
});

const restoredItem = (item) => ({
  groupName: item.group ?? '',
  name: item.name ?? '',
  brand: item.brand ?? '',
  grams: item.grams ?? 0,
  per100: {
    kcal: item.per100?.kcal ?? 0,
    protein: item.per100?.protein ?? 0,
    fat: item.per100?.fat ?? 0,
    carbs: item.per100?.carbs ?? 0,
  },
  estimated: !!item.estimated,
  productID: item.productID ?? null,
});

export function buildArchive(meals, favorites) {
  return {
    exportedAt: isoSeconds(Date.now()),
    favorites: favorites.map((favorite) => ({
      id: favorite.id,
      items: favorite.items.map(archivedItem),
      lastUsedAt: isoSeconds(favorite.lastUsedAt),
      savedAt: isoSeconds(favorite.savedAt),
      sourceText: favorite.sourceText ?? '',
      title: favorite.title,
    })),
    meals: meals.map((meal) => ({
      id: meal.id,
      items: meal.items.map(archivedItem),
      loggedAt: isoSeconds(meal.loggedAt),
      sourceText: meal.sourceText ?? '',
      title: meal.title ?? '',
      // Несётся, а не пересчитывается из позиций: это те числа, которые вернул
      // бэкенд на confirm, и пересборка их на выходе тихо подменила бы
      // серверную арифметику нашей.
      totals: {
        carbs: meal.totals.carbs,
        fat: meal.totals.fat,
        kcal: meal.totals.kcal,
        protein: meal.totals.protein,
      },
    })),
    version: CURRENT_VERSION,
  };
}

/** Датировано, потому что вторая выгрузка — это та, которую надо отличать от
 *  первой. */
export const exportFilename = () => `onay-qos-${new Date().toISOString().slice(0, 10)}.json`;

/**
 * Отдаёт файл человеку. На телефоне сначала пробуется системный «поделиться» —
 * это единственный путь, которым файл на iOS попадает в «Файлы» или в
 * мессенджер; ссылка с download там сохраняет молча и не всегда туда, куда ждут.
 */
export async function download(archive) {
  // Отступ и сортировка ключей: файл предполагается открывать и читать, а две
  // выгрузки одних и тех же данных должны чисто различаться диффом.
  const text = JSON.stringify(archive, null, 2);
  const name = exportFilename();
  const file = new File([text], name, { type: 'application/json' });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      return;
    } catch (error) {
      // Отмена «поделиться» — это не отказ: падаем на обычную загрузку.
      if (error?.name === 'AbortError') return;
    }
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function parseArchive(text) {
  const unreadable = L('Файл не читается — он повреждён или сделан не в этом приложении.');
  let archive;
  try {
    archive = JSON.parse(text);
  } catch {
    // Собственное сообщение парсера называет позицию в байтах — правильный
    // ответ не той аудитории.
    throw new Error(unreadable);
  }
  if (!archive || typeof archive !== 'object' || !Array.isArray(archive.meals)) {
    throw new Error(unreadable);
  }
  if ((archive.version ?? 1) > CURRENT_VERSION) {
    throw new Error(
      L('Файл сделан более новой версией приложения (формат %d). Обновите приложение.', archive.version),
    );
  }
  return archive;
}

/**
 * Добавляет то, чего на устройстве нет, и не трогает всё остальное.
 *
 * Записи сопоставляются по id, который обе модели и так несут, поэтому один и
 * тот же файл, импортированный дважды, во второй раз не меняет ничего, а старая
 * выгрузка, влитая в телефон, который с тех пор ел, сохраняет и то, и другое.
 * Это намеренно не замена: тот, кто восстанавливает бэкап, не может знать, во
 * что ему обойдётся затирание, пока оно не случилось.
 */
export async function restore(archive) {
  const state = mealsStore.get();
  const knownMeals = new Set(state.meals.map((meal) => meal.id));
  const knownFavorites = new Set(state.favorites.map((favorite) => favorite.id));

  const summary = { addedMeals: 0, skippedMeals: 0, addedFavorites: 0, skippedFavorites: 0 };
  const newMeals = [];
  const newFavorites = [];

  for (const archived of archive.meals ?? []) {
    if (!archived.id || knownMeals.has(archived.id)) { summary.skippedMeals++; continue; }
    newMeals.push({
      id: archived.id,
      title: archived.title ?? '',
      sourceText: archived.sourceText ?? '',
      loggedAt: Date.parse(archived.loggedAt),
      totals: {
        kcal: archived.totals?.kcal ?? 0,
        protein: archived.totals?.protein ?? 0,
        fat: archived.totals?.fat ?? 0,
        carbs: archived.totals?.carbs ?? 0,
      },
      items: (archived.items ?? []).map(restoredItem),
    });
    summary.addedMeals++;
  }

  for (const archived of archive.favorites ?? []) {
    if (!archived.id || knownFavorites.has(archived.id)) { summary.skippedFavorites++; continue; }
    newFavorites.push({
      id: archived.id,
      title: archived.title ?? '',
      sourceText: archived.sourceText ?? '',
      savedAt: Date.parse(archived.savedAt) || Date.now(),
      lastUsedAt: Date.parse(archived.lastUsedAt) || Date.now(),
      items: (archived.items ?? []).map(restoredItem),
    });
    summary.addedFavorites++;
  }

  if (newMeals.length) await idb.putMany(idb.MEALS, newMeals);
  if (newFavorites.length) await idb.putMany(idb.FAVORITES, newFavorites);

  mealsStore.set((current) => ({
    meals: [...current.meals, ...newMeals].sort((a, b) => b.loggedAt - a.loggedAt),
    favorites: [...current.favorites, ...newFavorites].sort((a, b) => b.lastUsedAt - a.lastUsedAt),
  }));

  return summary;
}
