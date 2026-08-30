// Тонкий клиент к go-tracker-ai. Порт APIClient.swift.
//
// Каждый вызов /chat/* аутентифицируется заголовком X-User-Id — UUID,
// сгенерированный клиентом, который бэкенд принимает как есть (см.
// internal/httpapi/middleware_user.go). CORS на сервере уже открыт и разрешает
// ровно эти три заголовка, так что веб-клиенту правок бэкенда не требуется.
//
// Разбор дат, ради которого в Swift держались два ISO8601DateFormatter, здесь
// не нужен: Date.parse понимает шестизначные доли секунды из Go
// («2026-07-23T00:38:04.204654+05:00») и сам усекает их до миллисекунд.

import { userID } from './identity.js';
import { L, languageStore } from '../i18n/index.js';

const BASE = (import.meta.env?.VITE_API_BASE || 'https://89-219-32-53.sslip.io').replace(/\/$/, '');

// Модель думает секунды, и молчащий запрос надо оборвать раньше, чем человек
// решит, что приложение сломалось.
const TIMEOUT_MS = 45000;

async function request(path, { method = 'GET', body } = {}) {
  const lang = languageStore.get().lang;
  const headers = {
    'X-User-Id': userID(),
    // Ставится на каждый вызов, не только на те, что с телом: черновик,
    // восстановленный через GET, отрисовывается на том языке, на котором собран.
    'Accept-Language': lang,
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    if (error?.name === 'TimeoutError') throw new Error(L('Сервер не ответил вовремя'));
    throw new Error(L('Нет ответа от сервера'));
  }

  if (!response.ok) {
    let message = null;
    try {
      message = (await response.json())?.error ?? null;
    } catch {
      // Тело не JSON — остаётся код статуса.
    }
    throw new Error(message || L('Ошибка сервера (%d)', response.status));
  }

  if (response.status === 204) return null;
  return response.json();
}

/**
 * Отправляет свободный текст. Каждое сообщение пересобирает черновик целиком
 * на сервере — поправки, добавления и удаления это всё просто слова («убери
 * чай», «хлеба было 60 грамм»), поэтому здесь нет ручек на отдельные позиции.
 *
 * Язык уходит и в теле, и в заголовке: названия блюд и продуктов, которые
 * составляет модель, — это содержимое, а не интерфейс, и перевести их постфактум
 * приложение не может.
 */
export const sendMessage = (text) =>
  request('/api/v1/chat/message', {
    method: 'POST',
    body: { text, lang: languageStore.get().lang },
  });

export const getDraft = () => request('/api/v1/chat/draft');
export const confirmDraft = () => request('/api/v1/chat/draft/confirm', { method: 'POST' });
export const cancelDraft = () => request('/api/v1/chat/draft', { method: 'DELETE' });
