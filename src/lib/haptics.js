// Тактильная отдача там, где она есть.
//
// В оригинале это .sensoryFeedback на семи экранах. В вебе Vibration API
// работает в Android-браузерах и не существует в iOS Safari вообще — то есть
// ровно там, откуда приложение родом, отдачи не будет. Поэтому подтверждение
// действия нигде не держится на вибрации: сердечко меняет заливку, кнопка
// отжимается, экран «Записано» появляется. Вибрация — добавка, а не сообщение.

const can = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

const buzz = (pattern) => {
  if (!can) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Некоторые браузеры бросают, если вкладка не в фокусе.
  }
};

export const tapLight = () => buzz(8);
export const tapSoft = () => buzz(12);
export const selection = () => buzz(5);
export const success = () => buzz([12, 40, 18]);
export const failure = () => buzz([18, 60, 18]);
