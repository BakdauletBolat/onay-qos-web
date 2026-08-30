// Когда приём пищи случился — в тех терминах, в которых человек его помнит:
// день и время суток («вчера, обед»), а не отметка времени.
//
// Порт MealDate.swift и enum MealSlot из MealRow.swift. Всё локально: бэкенд
// приёмы пищи не хранит, поэтому прошедший день — вопрос целиком клиентский.

import { L, currentLocale, firstCapitalized, languageStore } from '../i18n/index.js';
import { kkWeekdayDayMonth } from '../i18n/kkDates.js';

/** Латинские идентификаторы, чтобы имя случая и его подпись двигались
 *  независимо: подпись переводится, случай — нет. */
export const SLOTS = ['breakfast', 'lunch', 'snack', 'dinner'];

export function slotLabel(slot) {
  switch (slot) {
    case 'breakfast': return L('Завтрак');
    case 'lunch': return L('Обед');
    case 'snack': return L('Перекус');
    default: return L('Ужин');
  }
}

export function slotForHour(hour) {
  if (hour >= 5 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 16) return 'lunch';
  if (hour >= 16 && hour < 18) return 'snack';
  if (hour >= 18 && hour < 23) return 'dinner';
  return 'snack';
}

/** Час, которым штампуется приём пищи, когда слот выбрали руками, а не сняли
 *  с часов. Лежит внутри диапазона, который slotForHour отображает обратно в
 *  этот же слот, — выбранный и выведенный слот всегда согласны. */
export function canonicalHour(slot) {
  switch (slot) {
    case 'breakfast': return 8;
    case 'lunch': return 13;
    case 'snack': return 17;
    default: return 20;
  }
}

export const startOfDay = (date) => {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  return day;
};

export const isSameDay = (a, b) => startOfDay(a).getTime() === startOfDay(b).getTime();
export const isToday = (date) => isSameDay(date, new Date());

export function isYesterday(date) {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return isSameDay(date, yesterday);
}

/**
 * Отметка времени для приёма пищи: выбранный день в каноническом часе слота.
 *
 * Исключение — сегодня в том слоте, в котором часы уже находятся: там есть
 * настоящее время, и сплющивать 14:35 до 13:00 значит выбросить его, чтобы
 * сказать то же самое.
 */
export function resolveMealDate(day, slot) {
  const now = new Date();
  if (isToday(day) && slot === slotForHour(now.getHours())) return now;
  const resolved = startOfDay(day);
  resolved.setHours(canonicalHour(slot), 0, 0, 0);
  return resolved;
}

/** Как называется день везде, где он называется: относительно для двух дней,
 *  у которых есть собственные имена, и прописью для остальных. */
export function dayLabel(date) {
  if (isToday(date)) return L('Сегодня');
  if (isYesterday(date)) return L('Вчера');
  return longDate(date);
}

/** «Воскресенье, 30 августа» / «30 тамыз, жексенбі».
 *  Казахский собирается из собственной таблицы — см. i18n/kkDates.js. */
export function longDate(date) {
  if (languageStore.get().lang === 'kk') return kkWeekdayDayMonth(date);
  return firstCapitalized(
    new Intl.DateTimeFormat(currentLocale(), {
      weekday: 'long', day: 'numeric', month: 'long',
    }).format(date),
  );
}

/** «Вчера · Обед» — всё одной строкой, для подзаголовка. */
export const mealDateLabel = (day, slot) => `${dayLabel(day)} · ${slotLabel(slot)}`;

export function timeText(date) {
  return new Intl.DateTimeFormat(currentLocale(), { hour: '2-digit', minute: '2-digit' }).format(date);
}

/** Подзаголовок «Сегодня»: день недели, число, месяц. */
export const todayLine = () => longDate(new Date());

