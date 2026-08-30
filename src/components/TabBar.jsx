// Таб-бар. Порядок следует дизайну: действие добавления стоит первым, впереди
// двух экранов, которые оно наполняет.
//
// «+» — настоящая вкладка, а не кнопка, переодетая в неё. В iOS она когда-то
// отбрасывала выбор назад и поднимала полноэкранную шторку, и это было видно:
// полоса заметно дёргалась на «+» и обратно раньше, чем что-то открывалось.
// Рассказать, что ты съел, — это место в приложении, поэтому оно им и осталось.

import { NavLink } from 'react-router';
import { L } from '../i18n/index.js';
import { Plus, Sun, Heart, Person } from '../ds/icons.jsx';

const TABS = [
  // Только иконка: подпись повторила бы то, что «плюс» уже сказал. Программе
  // чтения с экрана полное имя достаётся через aria-label.
  { to: '/add', icon: Plus, label: () => L('Добавить продукт'), captioned: false },
  { to: '/', icon: Sun, label: () => L('Сегодня'), captioned: true, end: true },
  { to: '/favorites', icon: Heart, label: () => L('Избранное'), captioned: true },
  // Всё, что приложение знает о человеке, — в последнем слоте, где iOS держит
  // вкладку аккаунта и куда за ней тянется большой палец.
  { to: '/me', icon: Person, label: () => L('Я'), captioned: true },
];

export default function TabBar() {
  return (
    <nav className="tabbar" aria-label={L('Разделы')}>
      {TABS.map(({ to, icon: Icon, label, captioned, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `tab${isActive ? ' tab--on' : ''}`}
          aria-label={captioned ? undefined : label()}
        >
          {({ isActive }) => (
            <>
              <Icon size={22} filled={isActive && to === '/favorites'} />
              {captioned ? <span>{label()}</span> : null}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
