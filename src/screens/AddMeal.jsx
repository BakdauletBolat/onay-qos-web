// Экран добавления. Порт AddMealView.swift.
//
// Две фазы. Пока идёт составление, человек рассказывает, что съел, и бэкенд
// отвечает готовым черновиком; каждая поправка — ещё одно предложение, поэтому
// из органов управления здесь только поле ввода и два глагола, которыми поток
// заканчивается. После записи экран становится MealLogged.

import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { L } from '../i18n/index.js';
import { Close, ArrowUp, Heart, Warning } from '../ds/icons.jsx';
import Nav from '../components/Nav.jsx';
import DraftCard from '../components/DraftCard.jsx';
import ForkLoader from '../components/ForkLoader.jsx';
import MealLogged from './MealLogged.jsx';
import FavoriteDetail from './FavoriteDetail.jsx';
import { chatStore, restoreDraft, send, confirm, cancel, clearError, clearReply } from '../store/chat.js';
import { mealsStore, addMeal, mealFromChat, mealsForDay, sumTotals } from '../store/meals.js';
import { goalStore, dailyCalorieGoal } from '../store/goal.js';
import { resolveMealDate, mealDateLabel } from '../lib/mealDate.js';
import useKeyboardInset from '../lib/useKeyboardInset.js';
import { success, failure, tapLight } from '../lib/haptics.js';

/** Запасной ряд над клавиатурой, показываемый, только пока нет избранного.
 *
 *  Это не просто копирайт: нажатая подсказка попадает в поле как есть и уходит
 *  в модель дословно, поэтому здесь должно стоять то, что человек на этом языке
 *  действительно напечатал бы, — переводно звучащая фраза научила бы неправильно
 *  с ней разговаривать. */
const examples = () => [
  L('хлеб с курицей, 3 куска хлеба с маслом, чай'),
  L('120 г риса и котлета'),
  L('бургер в хардис, 250 ккал'),
];

export default function AddMeal() {
  const navigate = useNavigate();
  const location = useLocation();
  useKeyboardInset();

  // Какому дню принадлежит составляемый приём пищи, или null для «сейчас» —
  // обычный случай, прямо со вкладки «+». Ненулевой, только если поток начали
  // из дня в «Истории».
  const target = location.state?.day
    ? { day: new Date(location.state.day), slot: location.state.slot }
    : null;

  const chat = chatStore.use();
  const favorites = mealsStore.use((state) => state.favorites);
  const goals = goalStore.use();

  const [text, setText] = useState('');
  const [logged, setLogged] = useState(null);
  // Итог дня на момент записи: экран успеха пересказывает бюджет дня, и после
  // него ничто это число уже не меняет.
  const [consumedOnDay, setConsumedOnDay] = useState(0);
  const [openedFavorite, setOpenedFavorite] = useState(null);
  const [focused, setFocused] = useState(false);
  const input = useRef(null);

  const canSend = text.trim().length > 0 && !chat.isBusy;

  // Черновик переживает экран — он живёт на сервере, пока его не запишут или не
  // отменят, поэтому повторное открытие подхватывает с того же места.
  useEffect(() => { restoreDraft(); }, []);

  // Намеренно отдельным эффектом, а не хвостом первого: клавиатуре нечего
  // узнавать у сети, и ожидание холодного TLS-рукопожатия ради ответа на вопрос
  // «есть ли черновик» оставляло первый «+» за сессию просто стоять.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!chatStore.get().draft && !logged) input.current?.focus();
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (chat.errorMessage) failure(); }, [chat.errorMessage]);

  // Момент записи, а не момент открытия экрана: композер, оставленный открытым
  // через полночь, должен записаться в тот день, в который его подтвердили.
  const loggedAt = () => (target ? resolveMealDate(target.day, target.slot) : new Date());

  const persist = (dto) => {
    const meal = addMeal(mealFromChat(dto, target ? loggedAt() : null));
    const day = mealsForDay(mealsStore.get().meals, new Date(meal.loggedAt));
    setConsumedOnDay(sumTotals(day).kcal);
    clearReply();
    success();
    input.current?.blur();
    setLogged(meal);
  };

  const submit = () => {
    const value = text.trim();
    if (!value) return;
    setText('');
    // Сообщение может записать приём пищи сразу («записывай») — тот же исход,
    // что у кнопки, и попадает в то же место.
    send(value).then((meal) => { if (meal) persist(meal); });
  };

  const onConfirm = () => confirm().then((meal) => { if (meal) persist(meal); });

  const onCancel = async () => {
    await cancel();
    if (target) navigate(-1);
  };

  /** «Добавить ещё» — обратно к пустому композеру, не выходя из потока.
   *  Серверный разговор закрылся на confirm, поэтому следующее сообщение само
   *  начнёт новый; сбрасывать нечего, кроме экрана. */
  const again = () => {
    setLogged(null);
    setText('');
    input.current?.focus();
  };

  if (logged) {
    return (
      <MealLogged
        meal={logged}
        day={target?.day ?? null}
        consumedOnDay={consumedOnDay}
        goal={dailyCalorieGoal(goals)}
        primaryTitle={target ? L('Готово') : L('К главной')}
        onPrimary={() => (target ? navigate(-1) : navigate('/'))}
        onAddMore={again}
      />
    );
  }

  const showChips = focused && !chat.draft && text.length === 0;

  return (
    <div style={{ display: 'grid', gridTemplateRows: '1fr auto', minHeight: 0 }}>
      <div className="screen" style={{ display: 'grid', gridTemplateRows: 'auto 1fr', minHeight: 0 }}>
        <Nav
          title={L('Добавить')}
          // Только когда это не «сейчас»: день, в который пишется приём пищи, —
          // единственное, что может здесь удивить, а обычному случаю удивлять
          // нечем и строку тратить не на что.
          subtitle={target ? mealDateLabel(target.day, target.slot) : null}
          leading={
            target ? (
              <button type="button" className="icon-btn" onClick={() => navigate(-1)} aria-label={L('Закрыть')}>
                <Close size={20} />
              </button>
            ) : null
          }
          trailing={
            // Только на вкладке и только пока клавиатура поднята. Над журналом
            // ведущий «×» уже значит «уйти», и второй × в той же шапке с другим
            // смыслом хуже, чем никакого.
            !target && focused ? (
              <button
                type="button"
                className="icon-btn"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => input.current?.blur()}
                aria-label={L('Убрать клавиатуру')}
              >
                <Close size={20} />
              </button>
            ) : null
          }
        />

        {/* Уводит клавиатуру по нажатию на страницу. Перетаскивание — жест для
            тех, кто его знает; все остальные сначала пробуют нажать, и раньше
            это не делало ничего. */}
        <div
          className="gutter"
          style={{ paddingTop: 'var(--content-top)', paddingBottom: 'var(--screen-pad)' }}
          onClick={(event) => { if (event.target === event.currentTarget) input.current?.blur(); }}
        >
          {chat.draft ? (
            // Гасится, а не подменяется, пока летит поправка: черновик — это
            // контекст, против которого правят, и лоадер на его месте теряет
            // место в тексте.
            <div className={chat.isBusy ? 'dimmed' : undefined}><DraftCard draft={chat.draft} /></div>
          ) : chat.isBusy ? (
            <ForkLoader />
          ) : (
            // Пустое состояние говорит, чего этот экран от тебя хочет, и не
            // более того.
            <div className="fade-in">
              <div className="t22 w-bold" style={{ paddingBottom: 8 }}>{L('Расскажите, что вы съели')}</div>
              <div className="t13 c-2">{L('Обычными словами — я сам подберу продукты, порции и КБЖУ.')}</div>
            </div>
          )}
        </div>
      </div>

      <div className="composer-wrap">
        {chat.isBusy && chat.draft ? <ForkLoader compact /> : null}

        {chat.errorMessage ? (
          <div className="notice notice--error">
            <span className="notice__icon"><Warning size={14} /></span>
            <span>{chat.errorMessage}</span>
          </div>
        ) : !chat.draft && chat.reply && !chat.isBusy ? (
          // Достижимо только при статусе «none» («не нашёл упоминаний еды») —
          // когда есть черновик, карточка говорит это лучше.
          <div className="t13 c-2">{chat.reply}</div>
        ) : null}

        {chat.draft ? (
          <div className="btn-row">
            <button type="button" className="btn btn--danger" onClick={onCancel} disabled={chat.isBusy}>
              {L('Отменить')}
            </button>
            <span style={{ flex: 1 }} />
            {/* Всегда доступно: черновик записываем с момента, как он появился —
                незавершённого состояния у него нет. */}
            <button type="button" className="btn btn--primary" onClick={onConfirm} disabled={chat.isBusy}>
              {L('Записать')}
            </button>
          </div>
        ) : null}

        <div className="composer">
          <textarea
            ref={input}
            className="composer__input"
            rows={1}
            value={text}
            placeholder={chat.draft ? L('Дополнить или поправить…') : L('Что вы ели?')}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(event) => {
              setText(event.target.value);
              if (chat.errorMessage) clearError();
              const node = event.target;
              node.style.height = 'auto';
              node.style.height = `${node.scrollHeight}px`;
            }}
            onKeyDown={(event) => {
              // Enter отправляет только там, где есть отдельная клавиша перевода
              // строки, то есть на физической клавиатуре. На телефоне Enter — это
              // новая строка, и перехватывать его значит мешать писать.
              if (event.key === 'Enter' && !event.shiftKey && matchMedia('(pointer: fine)').matches) {
                event.preventDefault();
                submit();
              }
            }}
          />
          <button
            type="button"
            className={`send${canSend ? ' send--on' : ''}`}
            onClick={submit}
            tabIndex={canSend ? 0 : -1}
            aria-hidden={!canSend}
            aria-label={L('Отправить')}
          >
            <ArrowUp size={16} />
          </button>
        </div>

        {/* Последним в стопке: ряд ложится между композером и клавиатурой, а не
            над тем, что он наполняет. */}
        {showChips ? (
          <div className="chips">
            {favorites.length === 0
              ? examples().map((example) => (
                  <button
                    key={example}
                    type="button"
                    className="chip"
                    // Фокус остаётся на месте: поле уже живое, и смысл в том,
                    // чтобы продолжать печатать с того, что начала подсказка.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => setText(example)}
                  >
                    {L('«%@»', example)}
                  </button>
                ))
              : // Ограничено, а не прокручивается до конца: дальше первой горсти
                // это перестаёт быть рядом подсказок и начинает быть вкладкой
                // «Избранное», только хуже.
                favorites.slice(0, 8).map((favorite) => (
                  <button
                    key={favorite.id}
                    type="button"
                    className="chip"
                    onClick={() => {
                      // Сначала убрать клавиатуру: шторка, поднимающаяся в живую
                      // клавиатуру, дерётся с ней за низ экрана, и обе
                      // анимируются плохо.
                      input.current?.blur();
                      tapLight();
                      setOpenedFavorite(favorite);
                    }}
                  >
                    <span className="chip__icon"><Heart size={12} filled /></span>
                    {favorite.title}
                  </button>
                ))}
          </div>
        ) : null}
      </div>

      {/* Сохранённое блюдо уже посчитано, поэтому не идёт через модель заново
          текстом — оно открывает ту же шторку, что и вкладка «Избранное», и
          записывается из того, что сохранено. */}
      {openedFavorite ? (
        <FavoriteDetail
          favorite={openedFavorite}
          asSheet
          onClose={() => setOpenedFavorite(null)}
          onLogged={() => { setOpenedFavorite(null); navigate('/'); }}
        />
      ) : null}
    </div>
  );
}
