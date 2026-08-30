import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import './styles/tokens.css';
import './styles/app.css';

import App from './App.jsx';
import { initLanguage } from './i18n/index.js';
import { initTheme } from './store/theme.js';
import { loadAll } from './store/meals.js';
import { reconcileIdentity } from './lib/identity.js';
import { requestPersistence } from './db/idb.js';

// Порядок здесь — это порядок готовности к первой отрисовке.
//
// Язык ждём: таблица казахского приезжает динамическим импортом, и рисовать
// экран русскими ключами, чтобы через кадр переписать его, — это мигание,
// которого никто не просил. Дневник не ждём: приложение открывается на
// «Сегодня», список умеет быть пустым, а IndexedDB отвечает быстрее, чем
// человек успевает прочитать заголовок.
initTheme();

initLanguage().then(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});

loadAll();
reconcileIdentity();

// Дневник — единственная копия, и в вебе стереть его проще, чем на iOS.
// Просьба не вычищать хранилище при нехватке места ничего не гарантирует, но
// на установленном на домашний экран приложении её обычно удовлетворяют.
requestPersistence();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Регистрация падает на http и в приватном режиме. Приложение от этого
      // работать не перестаёт — просто не открывается офлайн.
    });
  });
}
