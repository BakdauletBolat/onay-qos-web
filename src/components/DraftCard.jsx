// Черновик приёма пищи на экране добавления. Это законченное предложение, а не
// форма: бэкенд уже выбрал каждый продукт, порцию и макрос, поэтому нажимать
// не на что — карточка сообщает, что будет записано, а человек либо пишет
// поправку, либо жмёт «Записать» (кнопки живут на нижней панели экрана, так что
// здесь остаётся чистое представление). Порт DraftCard.swift.

import { L, positionsText } from '../i18n/index.js';
import { Kicker, Section, ValueUnit, MacroPillRow, MacroPill, Tag } from '../ds/index.jsx';
import { kcalText } from '../lib/format.js';
import { draftItemCount } from '../store/chat.js';

export default function DraftCard({ draft }) {
  const count = draftItemCount(draft);
  const hasAssumedPortion = draft.groups.some((group) => group.items.some((item) => !item.grams_stated));

  return (
    <div>
      {/* Приём пищи одной строкой: что это и во что обходится. Число, о котором
          человек принимает решение, поэтому весит здесь столько же, сколько
          остаток дня на «Сегодня». */}
      <div style={{ paddingBottom: 16 }}>
        <div className="row-between" style={{ paddingBottom: 10 }}>
          <Kicker>{L('Черновик')}</Kicker>
          <span className="t12 c-2">{positionsText(count)}</span>
        </div>
        <div className="t17 w-bold" style={{ paddingBottom: 8 }}>
          {draft.title || L('Приём пищи')}
        </div>
        <div className="c-accent" style={{ paddingBottom: 10 }}>
          <ValueUnit
            value={kcalText(draft.totals.kcal)}
            unit={L('ккал')}
            valueClass="t32 w-bold"
            unitClass="t14"
          />
        </div>
        <MacroPillRow protein={draft.totals.protein} fat={draft.totals.fat} carbs={draft.totals.carbs} />
      </div>

      {draft.groups.map((group, index) => (
        <Section key={group.id} rule={index !== draft.groups.length - 1}>
          <div style={{ paddingBottom: 12 }}><Kicker>{group.name}</Kicker></div>
          <div style={{ display: 'grid', gap: 12 }}>
            {group.items.map((item) => <ItemRow key={item.id} item={item} />)}
          </div>
        </Section>
      ))}

      {/* Единственная подсказка о том, что здесь вообще можно править: на
          карточке ничего не нажимается, и без этой строки человек не узнает,
          что поправка — просто ещё одно сообщение. */}
      <div className="t11 c-2" style={{ paddingTop: 14 }}>
        {hasAssumedPortion
          ? L('Порции с «~» я прикинул сам. Поправьте сообщением: «хлеба 60 г», «убери чай».')
          : L('Поправить можно сообщением: «добавь кофе», «убери чай».')}
      </div>
    </div>
  );
}

function ItemRow({ item }) {
  const grams = item.grams_stated ? L('%d г', item.grams) : L('~%d г', item.grams);
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="t14 w-semibold">{item.name}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
          <span className={item.grams_stated ? 't11 c-2' : 't11 c-3'}>{grams}</span>
          {item.source === 'estimated' ? <Tag>{L('≈ оценка')}</Tag>
            : item.source === 'stated' ? <Tag>{L('с ваших слов')}</Tag> : null}
        </div>
      </div>
      <MacroPill kind="kcal" value={item.nutrition.kcal} />
    </div>
  );
}
