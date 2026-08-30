// Черновик приёма пищи и разговор с бэкендом от его имени. Порт
// ChatViewModel.swift.
//
// Сам черновик живёт на сервере (ключ — X-User-Id) ровно столько, сколько
// открыт; здесь только зеркало последнего ответа. Ручек на правку отдельных
// позиций нет: бэкенд пересобирает черновик из каждого сообщения, поэтому
// любое изменение — ещё одно предложение словами.

import { createStore } from '../lib/store.js';
import * as api from '../lib/api.js';

export const chatStore = createStore({
  draft: null,
  reply: null,
  isBusy: false,
  errorMessage: null,
});

function apply(response) {
  chatStore.set({
    reply: response?.reply ?? null,
    draft: response?.status === 'draft' ? response.draft : null,
  });
}

async function run(operation) {
  chatStore.set({ errorMessage: null, isBusy: true });
  try {
    const response = await operation();
    apply(response);
    return response?.meal ?? null;
  } catch (error) {
    chatStore.set({ errorMessage: error.message });
    return null;
  } finally {
    chatStore.set({ isBusy: false });
  }
}

/** Вызывается один раз при открытии, чтобы поднять недописанный черновик после
 *  перезагрузки — молча ничего не делает, если открытого не было. */
export async function restoreDraft() {
  try {
    apply(await api.getDraft());
  } catch {
    // Черновика нет или сеть недоступна: композер открывается пустым, и это
    // правильный ответ в обоих случаях.
  }
}

/** Отправляет свободный текст: новый приём пищи, добавление или поправку.
 *  Возвращает приём пищи, если сообщение заодно попросило его записать
 *  («записывай») — тот же исход, что у кнопки, и попадает в то же место. */
export const send = (text) => run(() => api.sendMessage(text));

/** Записывает черновик как есть. Возвращает готовый приём пищи, чтобы
 *  вызывающий сохранил его локально — бэкенд его не хранит. */
export const confirm = () => run(() => api.confirmDraft());

export async function cancel() {
  chatStore.set({ errorMessage: null, isBusy: true });
  try {
    await api.cancelDraft();
    chatStore.set({ draft: null, reply: null });
  } catch (error) {
    chatStore.set({ errorMessage: error.message });
  } finally {
    chatStore.set({ isBusy: false });
  }
}

export const clearError = () => chatStore.set({ errorMessage: null });
export const clearReply = () => chatStore.set({ reply: null });

/** Общее число позиций в черновике. */
export const draftItemCount = (draft) =>
  draft?.groups?.reduce((count, group) => count + group.items.length, 0) ?? 0;
