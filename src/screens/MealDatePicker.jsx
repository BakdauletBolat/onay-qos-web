// Выбирает день и время суток, к которым относится приём пищи, — один экран
// за каждым способом записать что-то задним числом («История» → «+»,
// избранное, перезаписанное на другой день). Порт MealDatePickerView.swift.
//
// Два вопроса в том порядке, в каком на них отвечают: какой день, потом какой
// приём пищи в нём. День берётся из календаря, а не из списка «вчера /
// позавчера» — на три дня назад относительный список перестаёт что-либо
// значить, а календарь продолжает работать. Будущие дни не предлагаются: там
// ещё ничего не съедено.
//
// Календарь здесь — <input type="date">, то есть родной пикер операционной
// системы. Своя сетка дней выглядела бы одинаково на всех платформах и
// проигрывала бы каждой из них по отдельности.

import { useState } from 'react';
import { L } from '../i18n/index.js';
import Sheet from '../components/Sheet.jsx';
import { SLOTS, slotLabel, slotForHour, startOfDay, dayLabel } from '../lib/mealDate.js';

const iso = (date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

export default function MealDatePicker({ initial, onPick, onClose }) {
  const [day, setDay] = useState(() => startOfDay(initial));
  // Слот по умолчанию — тот, в котором сейчас часы: выбирая «вчера» в обед,
  // чаще всего имеют в виду вчерашний обед.
  const [slot, setSlot] = useState(() => slotForHour(new Date().getHours()));

  const yesterday = startOfDay(new Date(Date.now() - 86400000));

  return (
    <Sheet title={L('Когда это было')} onClose={onClose}>
      <div style={{ paddingBottom: 18 }}>
        <label className="field">
          <span className="field__label">{L('День')}</span>
          <input
            className="input"
            type="date"
            value={iso(day)}
            max={iso(new Date())}
            onChange={(event) => {
              const [year, month, date] = event.target.value.split('-').map(Number);
              if (year) setDay(new Date(year, month - 1, date));
            }}
          />
        </label>
        <div className="choices choices--2">
          {[new Date(), yesterday].map((option) => (
            <button
              key={option.getTime()}
              type="button"
              className={`choice${startOfDay(option).getTime() === day.getTime() ? ' choice--on' : ''}`}
              onClick={() => setDay(startOfDay(option))}
            >
              {dayLabel(option)}
            </button>
          ))}
        </div>
      </div>

      <div style={{ paddingBottom: 20 }}>
        <div className="field__label">{L('Приём пищи')}</div>
        <div className="choices choices--2">
          {SLOTS.map((option) => (
            <button
              key={option}
              type="button"
              className={`choice${option === slot ? ' choice--on' : ''}`}
              onClick={() => setSlot(option)}
            >
              {slotLabel(option)}
            </button>
          ))}
        </div>
      </div>

      <button type="button" className="btn btn--primary btn--wide" onClick={() => onPick(day, slot)}>
        {L('Далее')}
      </button>
    </Sheet>
  );
}
