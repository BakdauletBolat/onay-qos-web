// Что показывается, пока бэкенд разбирает приём пищи. Ожидание настоящее —
// два вызова модели плюс поиск по каталогу, — поэтому у него продуманная
// анимация, а не спиннер. Порт FoodLoadingView.swift.
//
// Рисунок — собственный знак приложения: вилка рядом с тремя линейками списка.
// Здесь вилка помешивает, а линейки затираются одна за другой, что буквально и
// происходит на том конце: позиции выясняются по одной и записываются в список.
//
// В оригинале это Canvas на TimelineView(.animation), то есть перерисовка на
// каждый кадр из главного потока. Здесь то же движение отдано CSS: transform и
// opacity считает композитор, и во время ожидания сети не тратится ни кадра
// работы JS.

import { useEffect, useState } from 'react';
import { L } from '../i18n/index.js';

/** Приблизительные такты настоящего конвейера, чтобы ожидание читалось как
 *  продвижение, а не как неопределённое зависание. */
const steps = () => [L('Разбираю, что вы съели…'), L('Ищу продукты в базе…'), L('Считаю калории…')];

export default function ForkLoader({ compact = false }) {
  const [step, setStep] = useState(0);
  const captions = steps();

  useEffect(() => {
    // Тот же такт, что у затирания ниже, — подпись меняется в долю, а не
    // разъезжается с рисунком.
    const timer = setInterval(() => setStep((current) => (current + 1) % 3), 2400);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      className={`loader${compact ? ' loader--compact' : ''}`}
      role="status"
      aria-label={L('Обрабатываю')}
    >
      <Mark size={compact ? 28 : 96} />
      <div className="loader__caption" key={step}>{captions[step]}</div>
    </div>
  );
}

const Mark = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 1024 1024" aria-hidden="true" className="fork">
    <g className="fork__stir" fill="var(--accent)">
      <rect x="265" y="263" width="38" height="212" />
      <rect x="333.5" y="263" width="38" height="212" />
      <rect x="402" y="263" width="38" height="212" />
      <rect x="265" y="475" width="175" height="52" />
      <rect x="322.5" y="527" width="60" height="231" />
    </g>
    <g fill="var(--accent)">
      <rect className="fork__rule fork__rule--1" x="561" y="283" width="197" height="62" />
      <rect className="fork__rule fork__rule--2" x="561" y="480" width="197" height="62" />
      <rect className="fork__rule fork__rule--3" x="561" y="678" width="123" height="62" />
    </g>
  </svg>
);
