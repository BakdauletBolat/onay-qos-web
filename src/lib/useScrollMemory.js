// Возврат прокрутки туда, где её оставили.
//
// В data-режиме react-router это делает <ScrollRestoration/>, но data-режим
// здесь не нужен: все данные в памяти и читаются синхронно, загрузчикам нечего
// загружать. Поэтому восстановление написано руками — двадцать строк вместо
// перевода всего приложения на другой режим роутера.
//
// Ключ — location.key, уникальный для каждой записи в истории: возврат из
// приёма пищи попадает в ту же точку журнала, а новый переход на тот же адрес
// открывается сверху, как и должен.

import { useEffect } from 'react';
import { useLocation } from 'react-router';

const positions = new Map();

export default function useScrollMemory() {
  const { key } = useLocation();

  useEffect(() => {
    const node = document.querySelector('.screen');
    if (!node) return undefined;

    const saved = positions.get(key);
    if (saved) node.scrollTop = saved;

    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => positions.set(key, node.scrollTop));
    };
    node.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      node.removeEventListener('scroll', onScroll);
    };
  }, [key]);
}
