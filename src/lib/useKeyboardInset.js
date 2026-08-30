// Сколько экрана съела экранная клавиатура.
//
// Самая упрямая часть веб-порта. В iOS композер поднимался вместе с клавиатурой
// сам; в вебе поведение расходится по платформам:
//
// • Android с `interactive-widget=resizes-content` (стоит в index.html) сам
//   уменьшает layout-вьюпорт — тогда формула ниже даёт ноль, и ничего делать не
//   нужно.
// • iOS Safari layout-вьюпорт не трогает: 100dvh остаётся прежним, и всё, что
//   прижато к низу, уезжает под клавиатуру. Разницу видно только через
//   visualViewport, и её приходится компенсировать вручную.
//
// Значение кладётся в --kb на корне, а .app забирает его нижним отступом, так
// что композер и таб-бар поднимаются вместе, без отдельной логики на каждый.

import { useEffect } from 'react';

export default function useKeyboardInset() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return undefined;

    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // offsetTop учитывается потому, что iOS при открытой клавиатуре ещё и
        // сдвигает визуальный вьюпорт вверх, когда страницу проматывают.
        const inset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
        // Меньше 40px — это не клавиатура, а панель браузера, которая
        // сворачивается при прокрутке; реагировать на неё значит дёргать
        // раскладку на каждом скролле.
        document.documentElement.style.setProperty('--kb', `${inset > 40 ? Math.round(inset) : 0}px`);
      });
    };

    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    update();

    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
      document.documentElement.style.setProperty('--kb', '0px');
    };
  }, []);
}
