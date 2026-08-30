#!/usr/bin/env node
// Бюджет в байтах. Считает gzip каждого собранного ресурса и то, что реально
// приезжает на первый запуск, — то есть без ленивых чанков и без казахской
// таблицы.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = path.resolve(fileURLToPath(import.meta.url), '../../dist');

const walk = (dir, base = '') =>
  readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry);
    const rel = base ? `${base}/${entry}` : entry;
    return statSync(full).isDirectory() ? walk(full, rel) : [rel];
  });

const index = readFileSync(path.join(dist, 'index.html'), 'utf8');
const rows = walk(dist)
  .filter((file) => /\.(js|css|html|json|svg)$/.test(file) && file !== 'sw.js')
  .map((file) => {
    const bytes = readFileSync(path.join(dist, file));
    return { file, raw: bytes.length, gz: gzipSync(bytes, { level: 9 }).length };
  })
  .sort((a, b) => b.gz - a.gz);

// Стартовый чанк — то, на что ссылается index.html, плюс он сам.
const eager = rows.filter(
  (row) => row.file === 'index.html' || index.includes(`/${row.file}`),
);

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} кБ`;
const pad = (text, width) => String(text).padEnd(width);

console.log(`${pad('файл', 42)}${pad('raw', 12)}gzip`);
for (const row of rows) {
  const mark = eager.includes(row) ? '•' : ' ';
  console.log(`${mark} ${pad(row.file, 40)}${pad(kb(row.raw), 12)}${kb(row.gz)}`);
}
const total = (list) => list.reduce((sum, row) => sum + row.gz, 0);
console.log('');
console.log(`• стартовая загрузка: ${kb(total(eager))} gzip`);
console.log(`  всё вместе:         ${kb(total(rows))} gzip`);
