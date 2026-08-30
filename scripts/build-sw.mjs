#!/usr/bin/env node
// Генерирует dist/sw.js со списком собранных файлов.
//
// Workbox сюда не берётся сознательно: он весит больше, чем весь этот воркер, и
// умеет десяток стратегий, из которых нужны две. Список файлов подставляется
// после сборки, потому что имена в нём хешированные, а версия кэша считается от
// них же — новая сборка сама вытесняет старую.

import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(import.meta.url), '../..');
const dist = path.join(root, 'dist');

const walk = (dir, base = '') =>
  readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry);
    const rel = `${base}/${entry}`;
    return statSync(full).isDirectory() ? walk(full, rel) : [rel];
  });

const files = walk(dist)
  .filter((file) => !file.endsWith('/sw.js'))
  // Казахская таблица и чанки редких экранов подтягиваются по требованию:
  // держать их в предзагрузке значит платить трафиком за то, что большинство
  // не откроет.
  .filter((file) => !/\/kk-[^/]*\.js$/.test(file));

const version = createHash('sha256')
  .update(files.map((file) => readFileSync(path.join(dist, file))).join(''))
  .digest('hex')
  .slice(0, 12);

const sw = `// Сгенерировано scripts/build-sw.mjs — правьте генератор, не этот файл.
const CACHE = 'onayqos-${version}';
const SHELL = ${JSON.stringify(files, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Чужой источник — это бэкенд. Ответы модели зависят от черновика на сервере
  // и кэшированию не подлежат ни в каком виде.
  if (url.origin !== self.location.origin) return;

  // Переход по адресу отдаётся оболочкой из кэша: маршрутизация целиком
  // клиентская, и любой путь открывает один и тот же index.html.
  if (request.mode === 'navigate') {
    event.respondWith(caches.match('/index.html').then((cached) => cached || fetch(request)));
    return;
  }

  // Всё остальное — файлы с хешем в имени, то есть неизменяемые: сначала кэш,
  // сеть только если промах.
  event.respondWith(
    caches.match(request).then((cached) =>
      cached ||
      fetch(request).then((response) => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      }),
    ),
  );
});
`;

writeFileSync(path.join(dist, 'sw.js'), sw);
console.log(`sw.js  ${files.length} файлов  версия ${version}`);
