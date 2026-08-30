// «История» — полный дневник по дням, куда ведёт кнопка из шапки «Сегодня».
// Строки те же, что на «Сегодня» (см. MealDisclosure); заголовок дня добавляет
// полосу выполнения и теги макросов, чтобы прошедший день читался с одного
// взгляда, не раскрываясь. Порт JournalView.swift.
//
// Здесь же вписывается забытый приём пищи, потому что именно здесь и
// выясняется, что он забыт. Каждый заголовок дня добавляет прямо в свой день;
// кнопка в шапке покрывает дни, которых в списке нет вовсе — день, в который
// ничего не записали, секции здесь не имеет, а это ровно тот день, которому она
// нужнее всего.

import { useState } from 'react';
import { useNavigate } from 'react-router';
import { L } from '../i18n/index.js';
import { Section, TrackBar, MacroPillRow, Empty } from '../ds/index.jsx';
import { CalendarPlus, ChevronLeft, Plus, ForkKnife } from '../ds/icons.jsx';
import Nav from '../components/Nav.jsx';
import SwipeRow from '../components/SwipeRow.jsx';
import MealDisclosure from '../components/MealDisclosure.jsx';
import MealDatePicker from './MealDatePicker.jsx';
import { mealsStore, dayGroups, sumTotals, deleteMeal } from '../store/meals.js';
import { goalStore, dailyCalorieGoal } from '../store/goal.js';
import { kcalText } from '../lib/format.js';
import { dayLabel } from '../lib/mealDate.js';

export default function Journal() {
  const navigate = useNavigate();
  const meals = mealsStore.use((state) => state.meals);
  const goals = goalStore.use();
  const goal = dailyCalorieGoal(goals);
  // Не null, пока пикер поднят. Оба входа ставят это и различаются лишь днём,
  // с которого пикер открывается, — заголовок дня и шапка задают один вопрос
  // одинаково.
  const [picking, setPicking] = useState(null);

  const days = dayGroups(meals);

  // Пикер закрывается и сразу же уводит на композер. В iOS это приходилось
  // разводить через onDismiss, потому что две презентации, поменянные местами в
  // одном кадре, гонятся друг с другом; здесь вторая — переход по маршруту, и
  // гонки нет.
  const compose = (day, slot) => {
    setPicking(null);
    navigate('/add', { state: { day: day.getTime(), slot } });
  };

  return (
    <div className="screen">
      <Nav
        title={L('История')}
        leading={
          <button type="button" className="icon-btn" onClick={() => navigate(-1)} aria-label={L('Назад')}>
            <ChevronLeft size={20} />
          </button>
        }
        trailing={
          <button
            type="button"
            className="icon-btn"
            onClick={() => setPicking(new Date())}
            aria-label={L('Добавить за день')}
          >
            <CalendarPlus size={20} />
          </button>
        }
      />

      {days.length === 0 ? (
        <Empty
          icon={ForkKnife}
          title={L('Пока пусто')}
          text={L('Нажмите «Добавить продукт» и расскажите, что вы съели')}
        />
      ) : (
        <div className="gutter" style={{ paddingTop: 'var(--content-top)', paddingBottom: 24 }}>
          {days.map((day) => (
            <section className="day" key={day.day}>
              <DayHeader
                date={day.date}
                meals={day.meals}
                goal={goal}
                onAdd={() => setPicking(day.date)}
              />
              {day.meals.map((meal) => (
                <SwipeRow key={meal.id} onDelete={() => deleteMeal(meal.id)}>
                  <MealDisclosure meal={meal} />
                </SwipeRow>
              ))}
              <div style={{ height: 22 }} />
            </section>
          ))}
        </div>
      )}

      {picking ? (
        <MealDatePicker initial={picking} onClose={() => setPicking(null)} onPick={compose} />
      ) : null}
    </div>
  );
}

function DayHeader({ date, meals, goal, onAdd }) {
  const totals = sumTotals(meals);
  return (
    <Section rule={false}>
      <div className="row-between" style={{ paddingBottom: 8 }}>
        <span className="t15 w-bold">{dayLabel(date)}</span>
        <span className="t12 c-2" style={{ marginLeft: 'auto' }}>
          {L('%1$@ / %2$@ ккал', kcalText(totals.kcal), kcalText(goal))}
        </span>
        {/* Выше, чем кажется: видимый глиф достаточно мал, чтобы сидеть в строке
            заголовка, а область нажатия — нет. */}
        <button
          type="button"
          className="icon-btn"
          onClick={onAdd}
          aria-label={L('Добавить за %@', dayLabel(date))}
          style={{ width: 30, height: 30, alignSelf: 'center' }}
        >
          <Plus size={16} />
        </button>
      </div>
      <TrackBar progress={goal > 0 ? totals.kcal / goal : 0} />
      <div style={{ paddingTop: 8 }}>
        <MacroPillRow protein={totals.protein} fat={totals.fat} carbs={totals.carbs} />
      </div>
    </Section>
  );
}
