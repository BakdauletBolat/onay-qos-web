// Во что превращается экран добавления, когда приём пищи записан. Закрывает
// круг, который композер раньше оставлял открытым: приём пищи подтверждается
// именем и числом, а бюджет дня — то, на что человек собственно и пришёл
// повлиять, — пересказывается с уже посчитанным приёмом, так что ходить и
// смотреть не нужно. Порт MealLoggedView.swift.

import { L } from '../i18n/index.js';
import { Kicker, Section, ValueUnit, MacroPillRow, TrackBar, BrandMark } from '../ds/index.jsx';
import { kcalText } from '../lib/format.js';
import { dayLabel, isToday } from '../lib/mealDate.js';

export default function MealLogged({
  meal, day, consumedOnDay, goal, primaryTitle, onPrimary, onAddMore,
}) {
  // Может уйти в минус — день, прожитый сверх бюджета, стоит показать прямо, а
  // не подрезать нулём (то же решение, что на «Сегодня»).
  const remaining = goal - consumedOnDay;

  // День, в который попал приём пищи, или null для сегодня: запись задним
  // числом не меняет сегодняшнего бюджета, и «осталось сегодня» над числом,
  // принадлежащим прошлому вторнику, было бы единственной ложью этого экрана.
  const remainingKicker =
    !day || isToday(day) ? L('Осталось сегодня') : L('Осталось за %@', dayLabel(day));

  return (
    <div style={{ display: 'grid', gridTemplateRows: '1fr auto', minHeight: 0 }}>
      <div className="screen fade-in">
        <div className="gutter" style={{ paddingBottom: 'var(--screen-pad)' }}>
          <div style={{ display: 'grid', placeItems: 'center', padding: '24px 0 28px' }}>
            <BrandMark size={72} />
          </div>

          <Section>
            <div style={{ paddingBottom: 10 }}><Kicker>{L('Записано')}</Kicker></div>
            <div className="t22 w-bold" style={{ paddingBottom: 12 }}>
              {meal.title || L('Приём пищи')}
            </div>
            <div className="c-accent" style={{ paddingBottom: 12 }}>
              <ValueUnit
                value={kcalText(meal.totals.kcal)}
                unit={L('ккал')}
                valueClass="t44 w-bold"
                unitClass="t16"
              />
            </div>
            <MacroPillRow protein={meal.totals.protein} fat={meal.totals.fat} carbs={meal.totals.carbs} />
          </Section>

          <Section rule={false}>
            <div className="row-between" style={{ paddingBottom: 12 }}>
              <Kicker>{remainingKicker}</Kicker>
              <span className="t12 c-2">
                {L('%1$@ / %2$@ ккал', kcalText(consumedOnDay), kcalText(goal))}
              </span>
            </div>
            <div style={{ paddingBottom: 12 }}>
              <ValueUnit
                value={kcalText(remaining)}
                unit={L('ккал')}
                valueClass="t32 w-bold"
                unitClass="t14"
              />
            </div>
            <TrackBar progress={goal > 0 ? consumedOnDay / goal : 0} />
          </Section>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 10, padding: '12px var(--screen-pad)' }}>
        <button type="button" className="btn btn--primary btn--wide" onClick={onPrimary}>
          {primaryTitle}
        </button>
        <button type="button" className="btn btn--wide" onClick={onAddMore}>
          {L('Добавить ещё')}
        </button>
      </div>
    </div>
  );
}
