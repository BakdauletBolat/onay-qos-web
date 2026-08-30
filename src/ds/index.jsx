// Мелкие части, которые делят между собой все экраны. Порт DesignSystem.swift
// и MacroViews.swift.

import { L, currentLocale } from '../i18n/index.js';
import { gramsText, kcalText } from '../lib/format.js';
import { MACRO_ICONS } from './icons.jsx';

/** Метка секции: 10px, капсом, с разрядкой, в акценте. */
export const Kicker = ({ children }) => <div className="kicker">{String(children).toLocaleUpperCase(currentLocale())}</div>;

/**
 * Число с меньшей и тусклее единицей на базовой линии — макет повторяет эту
 * форму на полудюжине кеглей («1093 ккал», «109 г», «2100 ккал»). Два элемента,
 * а не склеенная строка: каждая половина масштабируется отдельно, а цвет
 * приходит от родителя, поэтому единица тускнеет под любым оттенком.
 */
export const ValueUnit = ({ value, unit, valueClass = 't18 w-semibold', unitClass = 't12' }) => (
  <div className="value-unit">
    <span className={valueClass}>{value}</span>
    <span className={`value-unit__unit ${unitClass}`}>{unit}</span>
  </div>
);

/** Один блок макета: содержимое, воздух, линейка 2px, ещё воздух. */
export const Section = ({ rule = true, className = '', children, ...rest }) => (
  <div className={`section${rule ? '' : ' section--bare'} ${className}`} {...rest}>
    {children}
  </div>
);

/** Плоская полоса макета: квадратные торцы, плоский трек, без радиуса. */
export const TrackBar = ({ progress, macro = false, color }) => {
  const clamped = Math.min(Math.max(progress || 0, 0), 1);
  return (
    <div className={`track${macro ? ' track--macro' : ''}`}>
      <div
        className="track__fill"
        style={{ transform: `scaleX(${clamped})`, ...(color ? { background: color } : null) }}
      />
    </div>
  );
};

/**
 * Ступенчатая шкала: сегменты, залитые до выбранного.
 *
 * Заменяет столбец радиокнопок везде, где варианты упорядочены. Пять кнопок
 * занимали две трети экрана и читались одним пятном шума; шкала говорит то же
 * одной строкой и добавляет то, что кнопки выбрасывали, — порядок. «Средняя»
 * стоит между «Лёгкой» и «Высокой», потому что она там нарисована, а не потому
 * что так говорят слова.
 */
export function SegmentedScale({ count, index, onChange, valueLabel }) {
  const pick = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.touches?.[0]?.clientX ?? event.clientX) - box.left;
    // Зоны меряются по всей ширине, вместе с зазорами: 8px на границе не стоят
    // арифметики, и туда всё равно никто не целится.
    const next = Math.min(Math.max(Math.floor(x / (box.width / count)), 0), count - 1);
    if (next !== index) onChange(next);
  };

  return (
    <div
      className="scale"
      role="slider"
      tabIndex={0}
      aria-valuenow={index + 1}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuetext={valueLabel?.(index)}
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); pick(event); }}
      onPointerMove={(event) => { if (event.buttons) pick(event); }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowUp') onChange(Math.min(index + 1, count - 1));
        if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') onChange(Math.max(index - 1, 0));
      }}
    >
      {Array.from({ length: count }, (_, position) => (
        <div key={position} className={`scale__seg${position <= index ? ' scale__seg--on' : ''}`} />
      ))}
    </div>
  );
}

/**
 * Белки / жиры / углеводы, у каждого свой глиф и свой цвет.
 *
 * Единственное место, где система отходит от «чернил на бумаге». В остальном
 * три серых ложатся на иерархию платформы и этого хватает, потому что рядом с
 * каждым числом есть слово. В колонках же все три читаются одной повторённой
 * формой, и понять, где какая, значит каждый раз прочитать подпись — цвет и
 * глиф отвечают на это раньше, чем туда доберётся глаз.
 */
export const MACROS = ['protein', 'fat', 'carbs'];

export const macroLabel = (kind) =>
  ({ protein: L('Белки'), fat: L('Жиры'), carbs: L('Углеводы') })[kind];

/** Что реально влезает в колонку, когда она несёт ещё и глиф. Укорачивать
 *  приходится только углеводы, на обоих языках. */
export const macroShortLabel = (kind) =>
  ({ protein: L('Белки'), fat: L('Жиры'), carbs: L('Углев.') })[kind];

export function MacroColumn({ kind, value, goal }) {
  const Icon = MACRO_ICONS[kind];
  const progress = goal > 0 ? value / goal : 0;
  return (
    <div
      role="group"
      aria-label={L('%1$@: %2$@ из %3$d грамм', macroLabel(kind), gramsText(value), Math.round(goal))}
    >
      <div className="macro-col__head">
        <span className={`macro-${kind}`}><Icon size={12} /></span>
        <span className="macro-col__name">{macroShortLabel(kind)}</span>
        <span className="macro-col__goal">{L('%d г', Math.round(goal))}</span>
      </div>
      <TrackBar progress={progress} macro color={`var(--macro-${kind}-color)`} />
      <div className="macro-col__value">
        <ValueUnit value={gramsText(value)} unit={L('г')} />
      </div>
    </div>
  );
}

export const MacroColumns = ({ protein, fat, carbs, goals }) => (
  <div className="macro-cols">
    <MacroColumn kind="protein" value={protein} goal={goals.protein} />
    <MacroColumn kind="fat" value={fat} goal={goals.fat} />
    <MacroColumn kind="carbs" value={carbs} goal={goals.carbs} />
  </div>
);

/** .tag макета: 11px, квадратный, вплотную к своим отступам. */
export const Tag = ({ children, accent = false }) => (
  <span className={`tag${accent ? ' tag--accent' : ''}`}>{children}</span>
);

/**
 * Одна цельная форма на вид, а не префикс + число + единица: односимвольный
 * префикс различает три макроса, но какая это буква — и ведёт ли она вообще —
 * свойство языка, а не макроса.
 */
const PILL_FORMAT = { kcal: '%d ккал', protein: 'Б %d г', fat: 'Ж %d г', carbs: 'У %d г' };

export const MacroPill = ({ kind, value }) => (
  <Tag accent={kind === 'kcal'}>{L(PILL_FORMAT[kind], Math.round(value))}</Tag>
);

/** Три макроса в строку — одна и та же линия под черновиком, записанным
 *  приёмом пищи, сохранённым блюдом и днём в журнале. */
export const MacroPillRow = ({ protein, fat, carbs }) => (
  <div className="pill-row">
    <MacroPill kind="protein" value={protein} />
    <MacroPill kind="fat" value={fat} />
    <MacroPill kind="carbs" value={carbs} />
  </div>
);

/** Квадратный бэйдж с инициалом, ведущий строку блюда. */
export const Badge = ({ text }) => (
  <div className="badge" aria-hidden="true">{text ? text.slice(0, 1).toLocaleUpperCase(currentLocale()) : '—'}</div>
);

/** Правый вынос калорий на строке: акцентное число над своей единицей. */
export const KcalReadout = ({ kcal }) => (
  <div className="kcal-readout">
    <div className="kcal-readout__value">{kcalText(kcal)}</div>
    <div className="kcal-readout__unit">{L('ккал')}</div>
  </div>
);

export const APP_NAME = 'Onay Qos';

/**
 * Логотип, нарисованный, а не положенный битмапом: вилка рядом с тремя
 * линейками списка, последняя короткая. Та же геометрия, что у иконки
 * приложения, на той же сетке в 1024 единицы.
 */
export const BrandMark = ({ size = 44, onAccent = true }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 1024 1024"
    role="img"
    aria-label={APP_NAME}
    style={{ background: onAccent ? 'var(--accent)' : 'transparent', flex: '0 0 auto' }}
  >
    {/* На акценте чернила — фиксированный почти-белый, тот же, что у иконки на
        домашнем экране; стоя на странице сам по себе, знак берёт акцент. */}
    <g fill={onAccent ? 'var(--on-accent)' : 'var(--accent)'}>
      <rect x="265" y="263" width="38" height="212" />
      <rect x="333.5" y="263" width="38" height="212" />
      <rect x="402" y="263" width="38" height="212" />
      <rect x="265" y="475" width="175" height="52" />
      <rect x="322.5" y="527" width="60" height="231" />
      <rect x="561" y="283" width="197" height="62" />
      <rect x="561" y="480" width="197" height="62" />
      <rect x="561" y="678" width="123" height="62" opacity="0.5" />
    </g>
  </svg>
);

export const BrandLockup = ({ markSize = 44, nameClass = 't22 w-bold' }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
    <BrandMark size={markSize} />
    <span className={nameClass} style={{ letterSpacing: '-0.3px' }}>{APP_NAME}</span>
  </div>
);

export const Empty = ({ icon: Icon, title, text }) => (
  <div className="empty">
    {Icon ? <div className="empty__icon"><Icon size={40} /></div> : null}
    <div className="empty__title">{title}</div>
    {text ? <div className="empty__text">{text}</div> : null}
  </div>
);
