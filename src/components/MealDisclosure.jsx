// Один записанный приём пищи как раскрывающаяся строка: строка-лицо, позиции
// под ней и ♡, чтобы сохранить всё целиком. Общий для «Сегодня» и «Истории» —
// оба экрана перечисляют один и тот же объект, значит перечисляют одинаково.
//
// Порт MealDisclosure.swift и MealRow.swift. DisclosureGroup заменён нативным
// <details>: раскрытие, доступность и работа с клавиатуры достаются даром, а
// состояния «открыт ли» в React заводить не приходится вовсе.

import { L, positionsText } from '../i18n/index.js';
import { Badge, KcalReadout, MacroPill, Tag } from '../ds/index.jsx';
import { Heart, ChevronRight } from '../ds/icons.jsx';
import { slotForHour, slotLabel, timeText } from '../lib/mealDate.js';
import {
  displayTitle, itemKcal, savedFavorite, toggleFavorite, mealsStore,
} from '../store/meals.js';
import { tapLight } from '../lib/haptics.js';

export function MealRow({ meal }) {
  const title = displayTitle(meal);
  const at = new Date(meal.loggedAt);
  const subtitle = `${slotLabel(slotForHour(at.getHours()))} · ${timeText(at)} · ${positionsText(meal.items.length)}`;

  return (
    <>
      <Badge text={title} />
      <div className="meal__text">
        <div className="meal__title">{title}</div>
        <div className="meal__meta">{subtitle}</div>
      </div>
      <KcalReadout kcal={meal.totals.kcal} />
    </>
  );
}

export default function MealDisclosure({ meal }) {
  // Избранное читается здесь, а не приходит от родителя: два места вызова
  // означали бы две копии сопоставления по названию, которые разъедутся.
  const favorites = mealsStore.use((state) => state.favorites);
  const saved = savedFavorite(favorites, meal);

  const onHeart = (event) => {
    // Сердечко живёт внутри summary, чтобы сохранение никогда не стоило
    // предварительного раскрытия: кнопка забирает нажатия в своих границах,
    // остальная строка по-прежнему переключает группу.
    event.preventDefault();
    event.stopPropagation();
    tapLight();
    toggleFavorite(meal);
  };

  return (
    <details className="meal">
      <summary className="meal__summary">
        <MealRow meal={meal} />
        <button
          type="button"
          className={`heart${saved ? ' heart--on' : ''}`}
          onClick={onHeart}
          aria-pressed={!!saved}
          aria-label={saved ? L('Убрать из избранного') : L('В избранное')}
        >
          <Heart size={16} filled={!!saved} />
        </button>
        <span className="meal__chevron"><ChevronRight size={16} /></span>
      </summary>
      <div className="meal__wrap">
        <div>
          <div className="meal__items">
            {meal.items.map((item, index) => (
              <div className="meal__item" key={`${item.name}-${index}`}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="meal__item-name">{item.name}</div>
                  <div className="meal__item-meta">
                    <span className="t11 c-2">{L('%d г', item.grams)}</span>
                    {/* Перенесено из черновика: эти макросы были догадкой модели,
                        а не показанием каталога. Стоит сказать и в журнале, где
                        число переживает разговор, который его породил. */}
                    {item.estimated ? <Tag>{L('≈ оценка')}</Tag> : null}
                  </div>
                </div>
                <MacroPill kind="kcal" value={itemKcal(item)} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </details>
  );
}
