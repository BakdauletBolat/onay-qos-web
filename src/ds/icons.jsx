// SF Symbols, обведённые вручную. Оригинал использует пятнадцать глифов, и
// иконочная библиотека ради них принесла бы на порядок больше, чем весит этот
// файл. Всё рисуется currentColor, поэтому цвет задаётся классом снаружи.

const Svg = ({ size = 20, children, ...rest }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...rest}
  >
    {children}
  </svg>
);

export const Plus = (p) => <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>;
export const Sun = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Svg>
);
export const Heart = ({ filled, ...p }) => (
  <Svg {...p} fill={filled ? 'currentColor' : 'none'}>
    <path d="M12 20.3 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9A4.6 4.6 0 0 1 19.4 13Z" />
  </Svg>
);
export const Person = (p) => (
  <Svg {...p}><circle cx="12" cy="8" r="3.6" /><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" /></Svg>
);
export const History = (p) => (
  <Svg {...p}>
    <path d="M3.5 9A9 9 0 1 1 3 12" />
    <path d="M3 4.5V9h4.5M12 7.5V12l3 2" />
  </Svg>
);
export const CalendarPlus = (p) => (
  <Svg {...p}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5" />
  </Svg>
);
export const Close = (p) => <Svg {...p}><path d="M6 6l12 12M18 6L6 18" /></Svg>;
export const ArrowUp = (p) => <Svg {...p} strokeWidth="2.4"><path d="M12 19V5M6 11l6-6 6 6" /></Svg>;
export const ForkKnife = (p) => (
  <Svg {...p}>
    <path d="M6 3v7a2 2 0 0 0 4 0V3M8 12v9M16 3c-1.5 1.5-2 3-2 5s.7 3 2 3 2-1 2-3-.5-3.5-2-5ZM16 11v10" />
  </Svg>
);
export const Warning = (p) => (
  <Svg {...p} fill="currentColor" stroke="none">
    <path d="M12 3.2 22 20H2Zm-1 6v5h2V9.2Zm0 6.6v2h2v-2Z" />
  </Svg>
);
export const Bolt = (p) => <Svg {...p} fill="currentColor" stroke="none"><path d="M13.5 2 5 13.2h5.2L9.8 22 19 10.4h-5.4Z" /></Svg>;
export const Drop = (p) => <Svg {...p} fill="currentColor" stroke="none"><path d="M12 2.6c4 4.7 6 7.9 6 10.4a6 6 0 0 1-12 0c0-2.5 2-5.7 6-10.4Z" /></Svg>;
export const Leaf = (p) => (
  <Svg {...p} fill="currentColor" stroke="none">
    <path d="M20.5 3.5C10 3.5 4.5 8 4.5 15c0 1.5.3 2.8.8 3.9L3 21.2l1.4 1.3 2.2-2.2c1.2.6 2.6.9 4.2.9 6.4 0 9.7-5.7 9.7-17.7Z" />
  </Svg>
);
export const ChevronRight = (p) => <Svg {...p}><path d="M9 5l7 7-7 7" /></Svg>;
export const ChevronLeft = (p) => <Svg {...p}><path d="M15 5l-7 7 7 7" /></Svg>;
export const Check = (p) => <Svg {...p} strokeWidth="2.4"><path d="M4 12.5 9.5 18 20 6.5" /></Svg>;
export const Download = (p) => <Svg {...p}><path d="M12 3v12M7.5 10.5 12 15l4.5-4.5M4 20h16" /></Svg>;
export const Upload = (p) => <Svg {...p}><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5M4 20h16" /></Svg>;

export const MACRO_ICONS = { protein: Bolt, fat: Drop, carbs: Leaf };
