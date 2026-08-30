// Сохранённое блюдо, раскрытое: что в нём и два способа положить его в
// дневник. Общий для «Избранного», где им открывается строка, и для ряда
// подсказок композера, где нажатие на сохранённое блюдо поднимает его вместо
// того, чтобы печатать название заново. Порт FavoriteMealDetailView.swift.
//
// Второй вход и есть причина, по которой запись идёт из собственных
// сохранённых позиций, а не отправкой названия обратно в модель: макросы уже
// один раз посчитаны, и вывод их из слов заново мог бы тихо ответить иначе.

import { useState } from 'react';
import { useNavigate } from 'react-router';
import { L, positionsText } from '../i18n/index.js';
import { Kicker, Section, ValueUnit, MacroPillRow, MacroPill, Tag } from '../ds/index.jsx';
import { Close } from '../ds/icons.jsx';
import Nav from '../components/Nav.jsx';
import Sheet from '../components/Sheet.jsx';
import MealDatePicker from './MealDatePicker.jsx';
import { favoriteTotals, groupItems, itemKcal, logFavorite } from '../store/meals.js';
import { kcalText } from '../lib/format.js';
import { resolveMealDate } from '../lib/mealDate.js';
import { success } from '../lib/haptics.js';

export default function FavoriteDetail({ favorite, asSheet = false, onClose, onLogged }) {
  const navigate = useNavigate();
  const [pickingDay, setPickingDay] = useState(false);

  const totals = favoriteTotals(favorite);
  const groups = groupItems(favorite.items);

  const log = (date) => {
    logFavorite(favorite, date);
    success();
    // Журнал, а не «Сегодня»: приём пищи, вписанный в прошлый вторник, виден
    // вообще только там, а у «сейчас» нет причин заканчиваться в другом месте.
    if (onLogged) onLogged();
    else navigate('/journal');
  };

  const body = (
    <>
      <Section>
        <div style={{ paddingBottom: 10 }}><Kicker>{L('Избранное')}</Kicker></div>
        <div className="t22 w-bold" style={{ paddingBottom: 12 }}>{favorite.title}</div>
        <div className="c-accent" style={{ paddingBottom: 12 }}>
          <ValueUnit
            value={kcalText(totals.kcal)}
            unit={L('ккал')}
            valueClass="t32 w-bold"
            unitClass="t16"
          />
        </div>
        <MacroPillRow protein={totals.protein} fat={totals.fat} carbs={totals.carbs} />
      </Section>

      {groups.map((group, index) => (
        <Section key={group.name || index} rule={index < groups.length - 1}>
          <div style={{ paddingBottom: 12 }}>
            <Kicker>{group.name || L('Состав')}</Kicker>
          </div>
          <div style={{ display: 'grid', gap: 12 }}>
            {group.items.map((item, position) => (
              <div key={`${item.name}-${position}`} style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="t14 w-semibold">{item.name}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                    <span className="t11 c-2">{L('%d г', item.grams)}</span>
                    {item.estimated ? <Tag>{L('≈ оценка')}</Tag> : null}
                  </div>
                </div>
                <MacroPill kind="kcal" value={itemKcal(item)} />
              </div>
            ))}
          </div>
        </Section>
      ))}
    </>
  );

  const actions = (
    <div style={{ display: 'grid', gap: 10, padding: '12px 0 0' }}>
      <button type="button" className="btn btn--primary btn--wide" onClick={() => log(new Date())}>
        {L('Записать сейчас')}
      </button>
      {/* Смысл хранить блюдо в том, что его едят снова, а «снова» иногда
          означает день, который только сейчас и заполняют. */}
      <button type="button" className="btn btn--wide" onClick={() => setPickingDay(true)}>
        {L('Записать на другой день')}
      </button>
    </div>
  );

  if (asSheet) {
    return (
      <>
        <Sheet title={favorite.title} onClose={onClose}>
          <div className="t12 c-2" style={{ marginTop: -8, marginBottom: 14 }}>
            {positionsText(favorite.items.length)}
          </div>
          {body}
          {actions}
        </Sheet>
        {pickingDay ? (
          <MealDatePicker
            initial={new Date()}
            onClose={() => setPickingDay(false)}
            onPick={(day, slot) => { setPickingDay(false); log(resolveMealDate(day, slot)); }}
          />
        ) : null}
      </>
    );
  }

  return (
    <div style={{ display: 'grid', gridTemplateRows: '1fr auto', minHeight: 0 }}>
      <div className="screen">
        <Nav
          title={L('Приём пищи')}
          leading={
            <button
              type="button"
              className="icon-btn"
              onClick={() => (onClose ? onClose() : navigate(-1))}
              aria-label={L('Закрыть')}
            >
              <Close size={20} />
            </button>
          }
        />
        <div className="gutter" style={{ paddingTop: 'var(--content-top)', paddingBottom: 'var(--screen-pad)' }}>
          {body}
        </div>
      </div>
      <div className="gutter" style={{ paddingBottom: 12 }}>{actions}</div>
      {pickingDay ? (
        <MealDatePicker
          initial={new Date()}
          onClose={() => setPickingDay(false)}
          onPick={(day, slot) => { setPickingDay(false); log(resolveMealDate(day, slot)); }}
        />
      ) : null}
    </div>
  );
}
