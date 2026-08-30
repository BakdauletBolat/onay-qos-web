// Первый запуск: пять шагов, из которых складывается дневная норма.
// Порт OnboardingView.swift.
//
// Колонки-колёса из iOS заменены линейками (см. components/Ruler.jsx) — по той
// же причине, что и в разделе «Я»: колеса в вебе нет, а прокрутка со
// scroll-snap отдаёт инерцию браузеру.

import { useState } from 'react';
import { L } from '../i18n/index.js';
import { Kicker, Section, TrackBar, ValueUnit, MacroColumns, BrandLockup } from '../ds/index.jsx';
import { Check } from '../ds/icons.jsx';
import Ruler from '../components/Ruler.jsx';
import {
  goalStore, dailyCalorieGoal, macroGoals, BODY_STATS,
  SEXES, sexLabel, ACTIVITY_LEVELS, WEIGHT_GOALS, weightGoalLabel,
} from '../store/goal.js';
import { kcalText } from '../lib/format.js';

const TOTAL = 5;

const activityLabel = (level) =>
  ({
    sedentary: L('Минимальная — сидячий образ жизни'),
    light: L('Лёгкая — 1–3 тренировки в неделю'),
    moderate: L('Средняя — 3–5 тренировок в неделю'),
    active: L('Высокая — 6–7 тренировок в неделю'),
    veryActive: L('Очень высокая — физический труд/спорт'),
  })[level];

export default function Onboarding({ onDone }) {
  const goals = goalStore.use();
  const [step, setStep] = useState(0);
  const set = (patch) => goalStore.set(patch);

  const next = () => (step < TOTAL - 1 ? setStep(step + 1) : onDone());

  return (
    <div style={{ display: 'grid', gridTemplateRows: 'auto 1fr auto', height: '100%', overflow: 'hidden' }}>
      {/* Шапка макета: маленький счётчик шагов над плоской линейкой. */}
      <div className="gutter" style={{ paddingTop: 'calc(var(--safe-t) + var(--content-top))' }}>
        <div className="row-between" style={{ paddingBottom: 10 }}>
          <Kicker>{L('Шаг %1$d из %2$d', step + 1, TOTAL)}</Kicker>
          {step < TOTAL - 1 ? (
            <button type="button" className="btn btn--quiet" style={{ padding: 0 }} onClick={onDone}>
              {L('Пропустить')}
            </button>
          ) : null}
        </div>
        <TrackBar progress={step / (TOTAL - 1)} />
      </div>

      <div className="screen gutter" style={{ paddingTop: 'var(--content-top)' }} key={step}>
        <div className="fade-in">
          {step === 0 ? (
            // Первый экран — это место, где приложение представляется, поэтому
            // логотип стоит над вопросом, а не в служебной полосе.
            <Step
              title={L('Расскажите о себе')}
              subtitle={L('Это поможет точнее посчитать дневную норму')}
              brand
            >
              <div className="choices choices--2">
                {SEXES.map((sex) => (
                  <Choice
                    key={sex}
                    label={sexLabel(sex)}
                    selected={goals.sex === sex}
                    onClick={() => set({ sex })}
                    tall
                  />
                ))}
              </div>
            </Step>
          ) : null}

          {step === 1 ? (
            <Step title={L('Возраст, рост и вес')}>
              <div style={{ display: 'grid', gap: 18 }}>
                <Labelled label={L('Возраст')}>
                  <Ruler values={BODY_STATS.ages} value={goals.age} onChange={(age) => set({ age })} unit={L('лет')} />
                </Labelled>
                <Labelled label={L('Рост, см')}>
                  <Ruler
                    values={BODY_STATS.heights}
                    value={goals.heightCM}
                    onChange={(heightCM) => set({ heightCM })}
                    unit={L('см')}
                  />
                </Labelled>
                <Labelled label={L('Вес, кг')}>
                  <Ruler
                    values={BODY_STATS.weights}
                    value={goals.weightKG}
                    onChange={(weightKG) => set({ weightKG })}
                    format={(value) => (Number.isInteger(value) ? String(value) : value.toFixed(1))}
                    unit={L('кг')}
                    majorEvery={2}
                  />
                </Labelled>
              </div>
            </Step>
          ) : null}

          {step === 2 ? (
            <Step title={L('Уровень активности')}>
              <div className="choices">
                {ACTIVITY_LEVELS.map((level) => (
                  <Choice
                    key={level}
                    label={activityLabel(level)}
                    selected={goals.activityLevel === level}
                    onClick={() => set({ activityLevel: level })}
                  />
                ))}
              </div>
            </Step>
          ) : null}

          {step === 3 ? (
            <Step title={L('Какая у вас цель?')}>
              <div className="choices">
                {WEIGHT_GOALS.map((goal) => (
                  <Choice
                    key={goal}
                    label={weightGoalLabel(goal)}
                    selected={goals.weightGoal === goal}
                    onClick={() => set({ weightGoal: goal })}
                  />
                ))}
              </div>
            </Step>
          ) : null}

          {step === 4 ? (
            // Заканчивается тем же крупным числом, которым главный экран
            // приложения открывает день.
            <Section rule={false}>
              <div style={{ paddingBottom: 12 }}><Kicker>{L('Ваша дневная норма')}</Kicker></div>
              <div style={{ paddingBottom: 14 }}>
                <ValueUnit
                  value={kcalText(dailyCalorieGoal(goals))}
                  unit={L('ккал')}
                  valueClass="t44 w-bold"
                  unitClass="t16"
                />
              </div>
              <div style={{ opacity: 0.85 }}>
                <MacroColumns protein={0} fat={0} carbs={0} goals={macroGoals(goals)} />
              </div>
              <div className="t12 c-2" style={{ paddingTop: 16, lineHeight: 1.5 }}>
                {L('Норму можно поменять в любой момент в разделе «Я».')}
              </div>
            </Section>
          ) : null}
        </div>
      </div>

      <div
        className="btn-row"
        style={{ padding: 'var(--screen-pad)', paddingBottom: 'calc(var(--screen-pad) + var(--safe-b))' }}
      >
        {step > 0 ? (
          <button type="button" className="btn" onClick={() => setStep(step - 1)}>{L('Назад')}</button>
        ) : null}
        <button type="button" className="btn btn--primary btn--wide" onClick={next}>
          {step < TOTAL - 1 ? L('Далее') : L('Начать')}
        </button>
      </div>
    </div>
  );
}

const Step = ({ title, subtitle, brand, children }) => (
  <div>
    {brand ? <div style={{ paddingBottom: 'var(--section-gap)' }}><BrandLockup /></div> : null}
    <h1 className="t32 w-bold" style={{ lineHeight: 1.15 }}>{title}</h1>
    {subtitle ? <p className="t13 c-2" style={{ paddingTop: 6, lineHeight: 1.45 }}>{subtitle}</p> : null}
    <div style={{ paddingTop: 'var(--section-gap)', paddingBottom: 24 }}>{children}</div>
  </div>
);

const Labelled = ({ label, children }) => (
  <div>
    <div className="field__label">{label}</div>
    {children}
  </div>
);

const Choice = ({ label, selected, onClick, tall }) => (
  <button
    type="button"
    className={`choice${selected ? ' choice--on' : ''}`}
    onClick={onClick}
    aria-pressed={selected}
    style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      gap: 8, textAlign: 'left', ...(tall ? { height: 64 } : null),
    }}
  >
    <span className="t14 w-semibold">{label}</span>
    {selected ? <Check size={14} /> : null}
  </button>
);
