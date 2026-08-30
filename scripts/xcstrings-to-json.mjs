#!/usr/bin/env node
// Localizable.xcstrings → src/i18n/{ru,kk}.json
//
// Ключи — русский исходный текст, ровно как в Localization.swift: вызовы
// L("Сегодня") читаются одинаково в обеих кодовых базах, а промах в поиске
// сам по себе даёт правильные русские слова.
//
// Поэтому в ru.json попадают только строки, где перевод отличается от ключа —
// всё остальное L() и так вернёт. На 169 ключах это экономит почти весь файл.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(import.meta.url), '../..');
const source = process.env.XCSTRINGS ||
  '/Users/faima/MyProjects/calorie/calorie/Localizable.xcstrings';
// Таблицы лежат в собственной папке, а не рядом с index.js: шаблонный
// импорт `./tables/${lang}.json` Rollup разбирает и режет в отдельный чанк,
// а `./${lang}.json` — нет, потому что это скан папки самого импортёра.
const outDir = path.join(root, 'src/i18n/tables');

const catalog = JSON.parse(readFileSync(source, 'utf8'));
const out = { ru: {}, kk: {} };
let missing = 0;

for (const [key, entry] of Object.entries(catalog.strings)) {
  if (!key) continue;
  for (const lang of ['ru', 'kk']) {
    const value = entry.localizations?.[lang]?.stringUnit?.value;
    if (value == null) {
      if (lang === 'kk') missing++;
      continue;
    }
    // Русский совпадает с ключом почти всегда — фолбэк L() покрывает это даром.
    if (lang === 'ru' && value === key) continue;
    out[lang][key] = value;
  }
}

// Веб-специфичные строки, которых в iOS-каталоге нет и не будет: единицы для
// линеек, aria-подписи, ошибки, которых на устройстве не бывает. Мержатся
// поверх, чтобы регенерация из каталога их не стёрла.
const extraPath = path.join(root, 'scripts/kk-extra.json');
if (existsSync(extraPath)) {
  const extra = JSON.parse(readFileSync(extraPath, 'utf8'));
  let added = 0;
  for (const [key, value] of Object.entries(extra)) {
    if (key.startsWith('__')) continue;
    out.kk[key] = value;
    added++;
  }
  console.log(`kk-extra    ${String(added).padStart(4)} строк поверх каталога`);
}

mkdirSync(outDir, { recursive: true });
for (const lang of ['ru', 'kk']) {
  const file = path.join(outDir, `${lang}.json`);
  writeFileSync(file, JSON.stringify(out[lang], null, 0) + '\n');
  const bytes = Buffer.byteLength(JSON.stringify(out[lang]));
  console.log(`${lang}.json  ${String(Object.keys(out[lang]).length).padStart(4)} строк  ${bytes} Б`);
}
if (missing) console.warn(`внимание: ${missing} ключей без казахского перевода — упадут в русский`);
