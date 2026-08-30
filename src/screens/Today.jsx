// «Сегодня» — первая вкладка, ограниченная текущим днём ровно так, как её
// кадрирует макет: сколько съедено из дневной нормы, три колонки макросов,
// затем сегодняшние приёмы пищи — теми же строками, какими их перечисляет
// «История» (MealDisclosure), поэтому приём пищи раскрывается и сохраняется с
// любого из двух экранов. Полный дневник живёт в JournalView, куда ведёт кнопка
// в шапке. Порт TodayView.swift.

import { useNavigate } from 'react-router';
import { L } from '../i18n/index.js';
import { Kicker, Section, ValueUnit, MacroColumns, TrackBar, Empty } from '../ds/index.jsx';
import { History, ForkKnife } from '../ds/icons.jsx';
import Nav from '../components/Nav.jsx';
import SwipeRow from '../components/SwipeRow.jsx';
import MealDisclosure from '../components/MealDisclosure.jsx';
import { mealsStore, mealsForDay, sumTotals, deleteMeal } from '../store/meals.js';
import { goalStore, dailyCalorieGoal, macroGoals } from '../store/goal.js';
import { kcalText } from '../lib/format.js';
import { todayLine } from '../lib/mealDate.js';

export default function Today() {
  const navigate = useNavigate();
  const allMeals = mealsStore.use((state) => state.meals);
  const goals = goalStore.use();

  const meals = mealsForDay(allMeals, new Date());
  const totals = sumTotals(meals);
  const goal = dailyCalorieGoal(goals);

  return (
    <div className="screen">
      <Nav
        title={L('Сегодня')}
        subtitle={todayLine()}
        leading={
          <button
            type="button"
            className="icon-btn"
            onClick={() => navigate('/journal')}
            aria-label={L('История')}
          >
            <History size={20} />
          </button>
        }
      />

      <div className="gutter" style={{ paddingTop: 'var(--content-top)' }}>
        <Section>
          <div className="row-between" style={{ paddingBottom: 12 }}>
            <Kicker>{L('За сегодня')}</Kicker>
            <span className="t12 c-2">{L('%1$@ / %2$@ ккал', kcalText(totals.kcal), kcalText(goal))}</span>
          </div>
          <div style={{ paddingBottom: 14 }}>
            <ValueUnit
              value={kcalText(totals.kcal)}
              unit={L('ккал')}
              valueClass="t44 w-bold"
              unitClass="t16"
            />
          </div>
          <TrackToGoal consumed={totals.kcal} goal={goal} />
        </Section>

        <Section>
          <div style={{ paddingBottom: 'var(--kicker-gap)' }}><Kicker>{L('БЖУ сегодня')}</Kicker></div>
          <MacroColumns
            protein={totals.protein}
            fat={totals.fat}
            carbs={totals.carbs}
            goals={macroGoals(goals)}
          />
        </Section>

        <div style={{ paddingBottom: 'var(--row-pad)' }}><Kicker>{L('Приёмы пищи')}</Kicker></div>

        {meals.length === 0 ? (
          <Empty
            icon={ForkKnife}
            title={L('Пока пусто')}
            text={L('Нажмите «Добавить продукт» и расскажите, что вы съели')}
          />
        ) : (
          <div style={{ paddingBottom: 24 }}>
            {meals.map((meal) => (
              // Отменить удаление нечем, и строка исчезает раньше, чем палец
              // уйдёт с экрана.
              <SwipeRow key={meal.id} onDelete={() => deleteMeal(meal.id)}>
                <MealDisclosure meal={meal} />
              </SwipeRow>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const TrackToGoal = ({ consumed, goal }) => (
  <div
    role="img"
    aria-label={L('За сегодня %1$@ из %2$@ килокалорий', kcalText(consumed), kcalText(goal))}
  >
    <TrackBar progress={goal > 0 ? consumed / goal : 0} />
  </div>
);
