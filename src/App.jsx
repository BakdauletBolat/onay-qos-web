// Каркас приложения: вкладки, ворота первого запуска и маршруты.
// Порт calorieApp.swift и ContentView.swift.
//
// Два полноэкранных .fullScreenCover, которыми iOS-версия поднимала выбор языка
// и онбординг, здесь стали воротами перед маршрутами. В ContentView им
// приходилось следить, чтобы обе шторки не поднялись одновременно (онбординг
// становится показуемым, только когда закрылся выбор языка); как
// последовательность ворот это условие выражать не нужно — оно просто есть.

import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Outlet, Navigate } from 'react-router';
import { languageStore } from './i18n/index.js';
import { goalStore } from './store/goal.js';
import TabBar from './components/TabBar.jsx';
import Today from './screens/Today.jsx';
import AddMeal from './screens/AddMeal.jsx';
import Favorites from './screens/Favorites.jsx';
import useScrollMemory from './lib/useScrollMemory.js';

// Ленивые ровно там, где это окупается: «Я» — самый большой экран, а онбординг
// и выбор языка человек видит один раз в жизни. Их код не должен лежать в
// стартовом чанке каждого запуска.
const Journal = lazy(() => import('./screens/Journal.jsx'));
const Me = lazy(() => import('./screens/Me.jsx'));
const Onboarding = lazy(() => import('./screens/Onboarding.jsx'));
const LanguagePicker = lazy(() => import('./screens/LanguagePicker.jsx'));

export default function App() {
  const { lang, hasChosen } = languageStore.use();
  const { hasOnboarded } = goalStore.use();

  // Пересборка дерева при смене языка вместо подписки в каждом компоненте,
  // который показывает текст. Язык меняют один раз в настройках, а L() читает
  // стор напрямую — см. i18n/index.js.
  return (
    <BrowserRouter key={lang}>
      <Suspense fallback={<Booting />}>
        {!hasChosen ? (
          <div className="app app--full"><LanguagePicker /></div>
        ) : !hasOnboarded ? (
          <div className="app app--full">
            <Onboarding onDone={() => goalStore.set({ hasOnboarded: true })} />
          </div>
        ) : (
          <Routes>
            <Route element={<Tabs />}>
              <Route index element={<Today />} />
              <Route path="add" element={<AddMeal />} />
              <Route path="favorites" element={<Favorites />} />
              <Route path="me" element={<Me />} />
            </Route>
            {/* Весь дневник — место, в котором читают, а не остановка по пути:
                экран получает всю высоту, и выход из него — та же кнопка
                «назад», которая сюда привела. */}
            <Route path="journal" element={<Full><Journal /></Full>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </Suspense>
    </BrowserRouter>
  );
}

function Tabs() {
  useScrollMemory();
  return (
    <div className="app">
      <Outlet />
      <TabBar />
    </div>
  );
}

function Full({ children }) {
  useScrollMemory();
  return <div className="app app--full">{children}</div>;
}

/** Пустой кадр вместо спиннера: чанк экрана приезжает за десятки миллисекунд,
 *  и крутилка успела бы только моргнуть. */
const Booting = () => <div className="app app--full" />;
