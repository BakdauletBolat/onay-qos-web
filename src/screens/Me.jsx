// «Я» — всё, что приложение знает о человеке: тело, активность, цель,
// настройки приложения и данные. Порт GoalSetupView.swift.
//
// Норма едет в подзаголовке шапки, а не в собственной полосе под ней: это
// число, ради которого сюда заходят, и оно должно быть видно, не соревнуясь с
// заголовком за верх экрана.

import { useRef, useState } from 'react';
import { L } from '../i18n/index.js';
import { Kicker, Section, SegmentedScale, BrandMark, APP_NAME } from '../ds/index.jsx';
import { Download, Upload } from '../ds/icons.jsx';
import Nav from '../components/Nav.jsx';
import Ruler from '../components/Ruler.jsx';
import Sheet from '../components/Sheet.jsx';
import {
  goalStore, dailyCalorieGoal, BODY_STATS, SEXES, sexLabel,
  ACTIVITY_LEVELS, activityShortLabel, activityHint,
  WEIGHT_GOALS, weightGoalShortLabel,
} from '../store/goal.js';
import { themeStore, APPEARANCES, appearanceLabel } from '../store/theme.js';
import { languageStore, LANGUAGES, setLanguage } from '../i18n/index.js';
import { mealsStore } from '../store/meals.js';
import { buildArchive, download, parseArchive, restore } from '../lib/archive.js';
import { kcalText } from '../lib/format.js';

export default function Me() {
  const goals = goalStore.use();
  const theme = themeStore.use();
  const language = languageStore.use();
  const { meals, favorites, storageError } = mealsStore.use();

  // Какое из трёх чисел открыто для правки, если вообще. По одному за раз: три
  // линейки не помещаются на телефоне, а линейка, которую никто не закрывает
  // руками, простояла бы до конца визита.
  const [editing, setEditing] = useState(null);
  // Что сказать человеку после импорта или неудачной выгрузки. Несёт
  // собственный заголовок: «готово» и «не вышло» хотят разных.
  const [report, setReport] = useState(null);
  const body = useRef(null);
  const file = useRef(null);

  const set = (patch) => goalStore.set(patch);

  const open = (field) => {
    setEditing((current) => (current === field ? null : field));
    // Линейка открывается под плитками, но прокрутка к этому моменту может быть
    // где угодно ниже: без этого она разворачивается за экраном и нажатие
    // читается как не сделавшее ничего.
    requestAnimationFrame(() => body.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const onExport = async () => {
    try {
      await download(buildArchive(meals, favorites));
    } catch (error) {
      setReport({ title: L('Не удалось выгрузить'), message: error.message });
    }
  };

  const onImport = async (event) => {
    const picked = event.target.files?.[0];
    event.target.value = '';
    if (!picked) return;
    try {
      const summary = await restore(parseArchive(await picked.text()));
      setReport({
        title: L('Импорт завершён'),
        message: L(
          'Приёмы пищи: добавлено %1$d, пропущено %2$d.\nСохранённые блюда: добавлено %3$d, пропущено %4$d.',
          summary.addedMeals, summary.skippedMeals, summary.addedFavorites, summary.skippedFavorites,
        ),
      });
    } catch (error) {
      setReport({ title: L('Не удалось загрузить'), message: error.message });
    }
  };

  return (
    <div className="screen">
      <Nav title={L('Я')} subtitle={L('Дневная норма: %@ ккал', kcalText(dailyCalorieGoal(goals)))} />

      <div className="gutter" style={{ paddingTop: 'var(--content-top)', paddingBottom: 'var(--screen-pad)' }}>
        {/* Рост, вес и возраст — плитками, открывающими линейку, а не полями
            ввода. Поля брали любое число: 700 кг заходили молча и возвращались
            дневной нормой. Линейка не может ошибиться, не требует ни проверки,
            ни закрытия, и это тот же жест, который уже просит онбординг. */}
        <Section ref={body}>
          <div style={{ paddingBottom: 'var(--kicker-gap)' }}><Kicker>{L('О вас')}</Kicker></div>

          <div className="choices choices--2" style={{ paddingBottom: 'var(--tile-gap)' }}>
            {SEXES.map((sex) => (
              <button
                key={sex}
                type="button"
                className={`choice${goals.sex === sex ? ' choice--on' : ''}`}
                onClick={() => set({ sex })}
              >
                {sexLabel(sex)}
              </button>
            ))}
          </div>

          <div className="choices choices--3">
            <StatTile
              open={editing === 'age'}
              label={L('Возраст')}
              value={String(goals.age)}
              onClick={() => open('age')}
            />
            <StatTile
              open={editing === 'height'}
              label={L('Рост')}
              value={L('%d см', goals.heightCM)}
              onClick={() => open('height')}
            />
            <StatTile
              open={editing === 'weight'}
              label={L('Вес')}
              value={`${goals.weightKG} ${L('кг')}`}
              onClick={() => open('weight')}
            />
          </div>

          {editing === 'age' ? (
            <Ruler values={BODY_STATS.ages} value={goals.age} onChange={(age) => set({ age })} unit={L('лет')} />
          ) : null}
          {editing === 'height' ? (
            <Ruler
              values={BODY_STATS.heights}
              value={goals.heightCM}
              onChange={(heightCM) => set({ heightCM })}
              unit={L('см')}
            />
          ) : null}
          {editing === 'weight' ? (
            <Ruler
              values={BODY_STATS.weights}
              value={goals.weightKG}
              onChange={(weightKG) => set({ weightKG })}
              format={(value) => (Number.isInteger(value) ? String(value) : value.toFixed(1))}
              unit={L('кг')}
              majorEvery={2}
            />
          ) : null}
        </Section>

        <Section>
          <div style={{ paddingBottom: 'var(--kicker-gap)' }}><Kicker>{L('Активность')}</Kicker></div>
          <SegmentedScale
            count={ACTIVITY_LEVELS.length}
            index={ACTIVITY_LEVELS.indexOf(goals.activityLevel)}
            onChange={(index) => set({ activityLevel: ACTIVITY_LEVELS[index] })}
            valueLabel={(index) => activityShortLabel(ACTIVITY_LEVELS[index])}
          />
          <div className="t14 w-semibold" style={{ paddingTop: 6 }}>
            {activityShortLabel(goals.activityLevel)}
          </div>
          <div className="t12 c-2" style={{ paddingTop: 2 }}>{activityHint(goals.activityLevel)}</div>
        </Section>

        <Section>
          <div style={{ paddingBottom: 'var(--kicker-gap)' }}><Kicker>{L('Цель')}</Kicker></div>
          <div className="choices choices--3">
            {WEIGHT_GOALS.map((goal) => (
              <button
                key={goal}
                type="button"
                className={`choice${goals.weightGoal === goal ? ' choice--on' : ''}`}
                onClick={() => set({ weightGoal: goal })}
              >
                {weightGoalShortLabel(goal)}
              </button>
            ))}
          </div>
        </Section>

        <Section>
          <div style={{ paddingBottom: 'var(--kicker-gap)' }}><Kicker>{L('Приложение')}</Kicker></div>

          {/* Каждый язык написан на себе — список языков, набранный тем, который
              ты покидаешь, бесполезен тому, кто его не читает. */}
          <SettingRow label={L('Язык')}>
            <select
              className="input"
              style={{ width: 'auto' }}
              value={language.lang}
              onChange={(event) => setLanguage(event.target.value)}
            >
              {LANGUAGES.map(({ id, endonym }) => <option key={id} value={id}>{endonym}</option>)}
            </select>
          </SettingRow>

          <div style={{ height: 1, background: 'var(--hairline)' }} />

          <SettingRow label={L('Оформление')}>
            <select
              className="input"
              style={{ width: 'auto' }}
              value={theme.appearance}
              onChange={(event) => themeStore.set({ appearance: event.target.value })}
            >
              {APPEARANCES.map((appearance) => (
                <option key={appearance} value={appearance}>{appearanceLabel(appearance)}</option>
              ))}
            </select>
          </SettingRow>
        </Section>

        {/* Вынести дневник и вернуть обратно. Две кнопки, а не две строки
            настроек: они делают что-то в момент нажатия, и строка, похожая на
            «Язык», но открывающая файловый диалог, — это ложь о том, во что
            обходится касание. */}
        <Section>
          <div style={{ paddingBottom: 'var(--kicker-gap)' }}><Kicker>{L('Данные')}</Kicker></div>

          <div className="btn-row">
            <button
              type="button"
              className="btn"
              style={{ flex: 1 }}
              onClick={onExport}
              // Писать пока нечего — кнопка выдала бы файл с двумя пустыми
              // списками.
              disabled={meals.length === 0 && favorites.length === 0}
            >
              <Download size={16} /> {L('Экспорт')}
            </button>
            <button type="button" className="btn" style={{ flex: 1 }} onClick={() => file.current?.click()}>
              <Upload size={16} /> {L('Импорт')}
            </button>
          </div>
          {/* Шире, чем .json, намеренно: файл, прошедший через мессенджер,
              облако или переименование, часто приезжает как обычный текст, и
              строгий фильтр оставил бы человека смотреть на собственную
              выгрузку, которую нельзя выбрать. */}
          <input
            ref={file}
            type="file"
            accept="application/json,text/plain,.json"
            hidden
            onChange={onImport}
          />

          {/* Оба вопроса, которые возникают до нажатия, а не после: что уйдёт в
              файл и не будет ли загрузка стоить того, что уже на устройстве. */}
          <div className="t12 w-semibold" style={{ paddingTop: 12 }}>
            {L('Приёмов пищи: %1$d · Сохранённых блюд: %2$d', meals.length, favorites.length)}
          </div>
          <div className="t12 c-2" style={{ paddingTop: 4, lineHeight: 1.5 }}>
            {L('Экспорт складывает всё это в один файл JSON. Импорт добавляет из файла то, чего на устройстве нет, и не трогает уже записанное.')}
          </div>

          {storageError ? (
            <div className="t12 c-accent" style={{ paddingTop: 8, lineHeight: 1.5 }}>
              {L('Браузер не даёт сохранить данные на устройстве — записи живут только до закрытия вкладки. Выгрузите их в файл.')}
            </div>
          ) : null}
        </Section>

        {/* Откуда взялось число и чьё это приложение. Мелкий шрифт, который
            читают один раз. */}
        <Section rule={false}>
          <div className="t12 c-2" style={{ lineHeight: 1.5 }}>
            {L('Пересчитывается по формуле Миффлина–Сан Жеора с поправкой на активность и цель.')}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 20 }}>
            <BrandMark size={20} />
            <span className="t11 w-semibold c-2">{APP_NAME}</span>
          </div>
        </Section>
      </div>

      {report ? (
        <Sheet title={report.title} onClose={() => setReport(null)}>
          <div className="t13 c-2" style={{ whiteSpace: 'pre-line', paddingBottom: 20 }}>{report.message}</div>
          <button type="button" className="btn btn--primary btn--wide" onClick={() => setReport(null)}>
            {L('Понятно')}
          </button>
        </Sheet>
      ) : null}
    </div>
  );
}

/** Плитка со значением. Открытая обведена акцентом: три одинаковые плитки с
 *  одной линейкой под ними иначе оставляют неясным, к какой из них она
 *  относится. */
const StatTile = ({ open, label, value, onClick }) => (
  <button
    type="button"
    className="choice"
    onClick={onClick}
    aria-expanded={open}
    style={open ? { boxShadow: 'inset 0 0 0 2px var(--accent)' } : undefined}
  >
    <span className="t11 c-2" style={{ display: 'block', fontWeight: 400 }}>{label}</span>
    <span className="t15 w-bold" style={{ display: 'block', paddingTop: 2 }}>{value}</span>
  </button>
);

const SettingRow = ({ label, children }) => (
  <div className="row-between" style={{ padding: '12px 0', alignItems: 'center' }}>
    <span className="t14">{label}</span>
    {children}
  </div>
);
