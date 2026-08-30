// Поиск строк. Порт Localization.swift + AppLanguage.swift + LanguageStore.swift.
//
// Ключ — русский исходный текст, поэтому промах возвращает уже правильные
// русские слова, а ru.json пуст: каждая русская строка совпадает со своим
// ключом. Русский язык не стоит ни байта, казахский (≈13 кБ) подгружается
// динамически только если его выбрали.
//
// Форматы printf-стилевые, а не шаблонные строки, по той же причине, что в
// Swift: казахский ставит подстановки не туда, где их ставит русский, поэтому
// переводчику нужны переставляемые слоты (%1$@, %2$d).

import { createStore, readLocal, writeLocal } from '../lib/store.js';
import { kkNumber } from './kkDates.js';

const KEY_LANG = 'app.language';
const KEY_CHOSEN = 'app.hasChosenLanguage';

/** Эндоним: язык называет себя сам и никогда не переводится — список языков,
 *  написанный на языке, который ты покидаешь, бесполезен тому, кто его не
 *  читает. */
export const LANGUAGES = [
  { id: 'ru', endonym: 'Русский', locale: 'ru-RU' },
  { id: 'kk', endonym: 'Қазақша', locale: 'kk-KZ' },
];

const localeOf = (lang) => (lang === 'kk' ? 'kk-KZ' : 'ru-RU');

const stored = readLocal(KEY_LANG);
const initialLang = stored === 'kk' || stored === 'ru' ? stored : 'ru';

export const languageStore = createStore(
  {
    lang: initialLang,
    // Отдельно от `lang`, чтобы «по умолчанию русский» и «выбрал русский»
    // остались различимы — на этом держится первый экран.
    hasChosen: readLocal(KEY_CHOSEN) === 'true',
    table: {},
  },
  (state) => {
    writeLocal(KEY_LANG, state.lang);
    writeLocal(KEY_CHOSEN, state.hasChosen);
    document.documentElement.lang = state.lang;
  },
);

const tables = { ru: {} };

/** Ставит язык, догрузив таблицу, если она ещё не здесь. */
export async function setLanguage(lang) {
  if (!tables[lang]) {
    tables[lang] = (await import(`./tables/${lang}.json`)).default;
  }
  languageStore.set({ lang, table: tables[lang] });
}

export function confirmLanguage(lang) {
  return setLanguage(lang).then(() => languageStore.set({ hasChosen: true }));
}

/** Догружает таблицу для языка, выбранного в прошлый раз, до первой отрисовки. */
export async function initLanguage() {
  const { lang } = languageStore.get();
  if (lang !== 'ru') await setLanguage(lang);
}

/**
 * Строка на текущем языке, с подстановками.
 *
 * Читает стор напрямую, без хука: перерисовку при смене языка обеспечивает
 * remount всего дерева по `key={lang}` в App.jsx. Язык меняют один раз в
 * настройках, и полный remount маленького дерева дешевле, чем подписка в
 * каждом компоненте, который показывает текст.
 */
export function L(key, ...args) {
  const { table, lang } = languageStore.get();
  const format = table[key] ?? key;
  return args.length ? fill(format, args, localeOf(lang)) : format;
}

const SPEC = /%(?:(\d+)\$)?([@d])/g;

function fill(format, args, locale) {
  let auto = 0;
  return format.replace(SPEC, (_, position, kind) => {
    const value = args[position ? Number(position) - 1 : auto++];
    if (value == null) return '';
    if (kind !== 'd') return String(value);
    // %d разделяет разряды по правилам языка — так же, как String(format:locale:)
    // в Swift. Для казахского считаем сами: Intl в Chrome отдаёт для kk-KZ
    // английскую группировку («2,546»), см. kkDates.js.
    return locale === 'kk-KZ' ? kkNumber(value) : new Intl.NumberFormat(locale).format(value);
  });
}

/** Текущая локаль как BCP-47 — для Intl.DateTimeFormat и Intl.NumberFormat.
 *  Следует выбранному языку, а не региону телефона: телефон в английской
 *  локали всё ещё принадлежит человеку, читающему приложение по-казахски. */
export function currentLocale() {
  return localeOf(languageStore.get().lang);
}

/** Русские и казахские названия дней и месяцев приходят из Intl строчными,
 *  а заголовкам нужна заглавная. */
export function firstCapitalized(text) {
  if (!text) return text;
  return text[0].toLocaleUpperCase(currentLocale()) + text.slice(1);
}

const plurals = new Map();

/**
 * Число позиций в приёме пищи. Согласование — грамматика, а не копирайт,
 * поэтому живёт здесь, а не в каталоге: русский выбирает одну из трёх форм по
 * числу, казахский существительное после числительного не склоняет вообще.
 * Одна переводимая строка не может выразить и то, и другое.
 */
export function positionsText(count) {
  const { lang } = languageStore.get();
  if (lang === 'kk') return `${count} өнім`;
  let rules = plurals.get('ru');
  if (!rules) {
    rules = new Intl.PluralRules('ru-RU');
    plurals.set('ru', rules);
  }
  const word = { one: 'позиция', few: 'позиции', many: 'позиций', other: 'позиций' }[rules.select(count)];
  return `${count} ${word}`;
}
