// Линейка вместо колеса пикера.
//
// В iOS возраст, рост и вес выбираются Picker(.wheel). В вебе колеса нет, а
// рукописная эмуляция инерции всегда чуть отстаёт от пальца. Горизонтальная
// линейка на scroll-snap отдаёт и инерцию, и защёлкивание браузеру — то есть
// нативному коду, — и потому идёт плавнее всего, что можно написать на JS.
//
// Диапазоны берутся из BODY_STATS (store/goal.js), общих с онбордингом: вес,
// выставленный на первом запуске, должен выбираться и при редактировании.

import { useEffect, useRef } from 'react';
import { selection } from '../lib/haptics.js';

const TICK = 14;

export default function Ruler({ values, value, onChange, format = String, unit, majorEvery = 5 }) {
  const track = useRef(null);
  const programmatic = useRef(false);
  const settle = useRef(0);

  const index = Math.max(0, values.indexOf(value));

  // Внешняя смена значения (сброс, импорт) прокручивает линейку, но не считается
  // выбором пользователя — иначе onChange звал бы сам себя по кругу.
  useEffect(() => {
    const node = track.current;
    if (!node) return;
    const target = index * TICK;
    if (Math.abs(node.scrollLeft - target) < 1) return;
    programmatic.current = true;
    node.scrollTo({ left: target, behavior: 'auto' });
    // Один кадр, чтобы событие scroll от этой прокрутки успело пройти мимо.
    requestAnimationFrame(() => { programmatic.current = false; });
  }, [index]);

  const onScroll = () => {
    if (programmatic.current) return;
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const node = track.current;
      if (!node) return;
      const next = Math.min(Math.max(Math.round(node.scrollLeft / TICK), 0), values.length - 1);
      if (values[next] !== value) {
        selection();
        onChange(values[next]);
      }
    }, 60);
  };

  return (
    <div className="ruler">
      <div className="ruler__value">
        <span className="t22 w-bold">{format(value)}</span>
        {unit ? <span className="t12 c-2">{unit}</span> : null}
      </div>
      <div style={{ position: 'relative' }}>
        <div
          className="ruler__track"
          ref={track}
          onScroll={onScroll}
          role="slider"
          tabIndex={0}
          aria-valuenow={typeof value === 'number' ? value : undefined}
          aria-valuemin={values[0]}
          aria-valuemax={values[values.length - 1]}
          aria-valuetext={`${format(value)}${unit ? ` ${unit}` : ''}`}
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight') onChange(values[Math.min(index + 1, values.length - 1)]);
            if (event.key === 'ArrowLeft') onChange(values[Math.max(index - 1, 0)]);
          }}
        >
          {values.map((item, position) => (
            <div
              key={item}
              className={`ruler__tick${position % majorEvery === 0 ? ' ruler__tick--major' : ''}`}
            />
          ))}
        </div>
        <div className="ruler__needle" />
      </div>
    </div>
  );
}
