// Телосложение, уровень активности и дневная норма, посчитанная из них
// (Миффлин — Сан Жеор, та же формула, что под капотом у всех трекеров).
// Порт UserGoalStore.swift. Хранится в localStorage: профиль один, а не
// коллекция, поэтому IndexedDB здесь был бы избыточен.

import { createStore, readLocal, writeLocal } from '../lib/store.js';
import { L } from '../i18n/index.js';

const K = {
  hasOnboarded: 'goal.hasOnboarded',
  heightCM: 'goal.heightCM',
  weightKG: 'goal.weightKG',
  age: 'goal.age',
  sex: 'goal.sex',
  activityLevel: 'goal.activityLevel',
  weightGoal: 'goal.weightGoal',
};

export const SEXES = ['male', 'female'];
export const sexLabel = (sex) => (sex === 'male' ? L('Мужской') : L('Женский'));

export const ACTIVITY_LEVELS = ['sedentary', 'light', 'moderate', 'active', 'veryActive'];

/** Степень без пояснения: под шкалой активности название и его расшифровка —
 *  две по-разному набранные строки, а резать label по тире значило бы
 *  привязать вёрстку к пунктуации переводчика. */
export function activityShortLabel(level) {
  switch (level) {
    case 'sedentary': return L('Минимальная');
    case 'light': return L('Лёгкая');
    case 'moderate': return L('Средняя');
    case 'active': return L('Высокая');
    default: return L('Очень высокая');
  }
}

/** Вторая строка подписи — то, по чему уровень узнаётся. */
export function activityHint(level) {
  switch (level) {
    case 'sedentary': return L('сидячий образ жизни');
    case 'light': return L('1–3 тренировки в неделю');
    case 'moderate': return L('3–5 тренировок в неделю');
    case 'active': return L('6–7 тренировок в неделю');
    default: return L('физический труд или спорт');
  }
}

export function activityMultiplier(level) {
  switch (level) {
    case 'sedentary': return 1.2;
    case 'light': return 1.375;
    case 'moderate': return 1.55;
    case 'active': return 1.725;
    default: return 1.9;
  }
}

export const WEIGHT_GOALS = ['lose', 'maintain', 'gain'];

export function weightGoalLabel(goal) {
  switch (goal) {
    case 'lose': return L('Похудение');
    case 'maintain': return L('Поддержание веса');
    default: return L('Набор массы');
  }
}

/** Для сегментированного контрола: «Поддержание веса» не влезает в треть
 *  экрана и возвращается обрезанным. */
export function weightGoalShortLabel(goal) {
  switch (goal) {
    case 'lose': return L('Похудеть');
    case 'maintain': return L('Поддерживать');
    default: return L('Набрать');
  }
}

/** Суточная поправка к TDEE — классические ±500 ккал под ~0.5 кг в неделю. */
function calorieAdjustment(goal) {
  switch (goal) {
    case 'lose': return -500;
    case 'maintain': return 0;
    default: return 400;
  }
}

const num = (key, fallback) => {
  const raw = readLocal(key);
  const value = raw === null ? NaN : Number(raw);
  return Number.isFinite(value) ? value : fallback;
};

const oneOf = (key, allowed, fallback) => {
  const raw = readLocal(key);
  return allowed.includes(raw) ? raw : fallback;
};

export const goalStore = createStore(
  {
    hasOnboarded: readLocal(K.hasOnboarded) === 'true',
    heightCM: num(K.heightCM, 170),
    weightKG: num(K.weightKG, 70),
    age: num(K.age, 25),
    sex: oneOf(K.sex, SEXES, 'male'),
    activityLevel: oneOf(K.activityLevel, ACTIVITY_LEVELS, 'moderate'),
    weightGoal: oneOf(K.weightGoal, WEIGHT_GOALS, 'maintain'),
  },
  (state) => {
    for (const key of Object.keys(K)) writeLocal(K[key], state[key]);
  },
);

/** BMR по Миффлину — Сан Жеору, помноженный на активность и сдвинутый под
 *  цель по весу. */
export function dailyCalorieGoal(state = goalStore.get()) {
  const { sex, weightKG, heightCM, age, activityLevel, weightGoal } = state;
  const bmr =
    sex === 'male'
      ? 10 * weightKG + 6.25 * heightCM - 5 * age + 5
      : 10 * weightKG + 6.25 * heightCM - 5 * age - 161;
  const tdee = bmr * activityMultiplier(activityLevel);
  return Math.round(Math.max(tdee + calorieAdjustment(weightGoal), 1000));
}

/** Делит норму на макронутриенты в пропорции 25 % белка / 30 % жира /
 *  45 % углеводов, переводя по 4/9/4 ккал на грамм. Контрольные цифры макета
 *  (130 / 70 / 240 г на 2200 ккал) лежат на этом разбиении, поэтому колонки
 *  заполняются так, как были нарисованы. */
export function macroGoals(state = goalStore.get()) {
  const kcal = dailyCalorieGoal(state);
  return {
    protein: Math.round((kcal * 0.25) / 4),
    fat: Math.round((kcal * 0.3) / 9),
    carbs: Math.round((kcal * 0.45) / 4),
  };
}

/** Значения, которые предлагают линейки возраста, роста и веса.
 *  Здесь, а не в двух экранах, которые спрашивают: онбординг и «Я» задают один
 *  и тот же вопрос, а разъехавшиеся диапазоны означали бы, что вес, выставленный
 *  на первом запуске, нельзя выбрать повторно при редактировании. */
export const BODY_STATS = {
  ages: Array.from({ length: 91 }, (_, i) => 10 + i),
  heights: Array.from({ length: 101 }, (_, i) => 120 + i),
  // Полукилограммовый шаг: вес пересматривают чаще всего и мелкими долями.
  weights: Array.from({ length: 341 }, (_, i) => 30 + i * 0.5),
};
