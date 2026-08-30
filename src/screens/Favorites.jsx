// «Избранное» — приёмы пищи, сохранённые из журнала для записи в одно
// нажатие, и вторая вкладка приложения. Порядок по свежести, а не по алфавиту:
// сверху должно быть то, что записал бы прямо сейчас. Порт FavoritesView.swift.
//
// Строки говорят на том же языке, что строка приёма пищи: квадратный бэйдж с
// инициалом, название над мета-строкой, калории справа в акценте. Нажатие
// открывает состав — запись это отдельная кнопка, а не то, что может случиться
// от промаха.

import { useState } from 'react';
import { useNavigate } from 'react-router';
import { L, positionsText } from '../i18n/index.js';
import { Badge, KcalReadout, Empty } from '../ds/index.jsx';
import { Heart } from '../ds/icons.jsx';
import Nav from '../components/Nav.jsx';
import SwipeRow from '../components/SwipeRow.jsx';
import FavoriteDetail from './FavoriteDetail.jsx';
import { mealsStore, favoriteTotals, deleteFavorite } from '../store/meals.js';

export default function Favorites() {
  const navigate = useNavigate();
  const favorites = mealsStore.use((state) => state.favorites);
  const [selected, setSelected] = useState(null);

  return (
    <div className="screen">
      <Nav title={L('Избранное')} />

      {favorites.length === 0 ? (
        <Empty
          icon={Heart}
          title={L('Пока нет избранного')}
          text={L('Откройте «Историю» и нажмите ♡ на приёме пищи, чтобы сохранить его целиком')}
        />
      ) : (
        <div className="gutter" style={{ paddingTop: 'var(--content-top)', paddingBottom: 24 }}>
          {favorites.map((favorite) => (
            <SwipeRow key={favorite.id} onDelete={() => deleteFavorite(favorite.id)}>
              <button
                type="button"
                className="meal__summary"
                style={{ width: '100%' }}
                onClick={() => setSelected(favorite)}
              >
                <Badge text={favorite.title} />
                <div className="meal__text">
                  <div className="meal__title">{favorite.title}</div>
                  <div className="meal__meta">{positionsText(favorite.items.length)}</div>
                </div>
                <KcalReadout kcal={favoriteTotals(favorite).kcal} />
              </button>
            </SwipeRow>
          ))}
        </div>
      )}

      {selected ? (
        <FavoriteDetail
          favorite={selected}
          asSheet
          onClose={() => setSelected(null)}
          onLogged={() => { setSelected(null); navigate('/journal'); }}
        />
      ) : null}
    </div>
  );
}
