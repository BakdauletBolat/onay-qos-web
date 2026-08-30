// UUID v4, работающий и вне защищённого контекста.
//
// `crypto.randomUUID()` по спецификации доступен только в secure context —
// HTTPS или localhost. Открытое по локальному адресу (`http://192.168.0.2:5173`,
// обычный способ посмотреть сборку с телефона) приложение под это условие не
// подпадает, и метод там просто не существует:
//
//   TypeError: crypto.randomUUID is not a function
//
// Идентификаторы нужны на каждую запись приёма пищи, так что без запасного
// пути добавление еды по локальной сети падало.
//
// `crypto.getRandomValues()` таким ограничением не связан — он лежит на Crypto,
// а не на SubtleCrypto, — поэтому качество случайности не страдает. Math.random
// остаётся третьим эшелоном: он не криптостойкий, но эти идентификаторы никого
// не аутентифицируют, они лишь различают строки в дневнике.

export function uuid() {
  const c = globalThis.crypto;
  if (typeof c?.randomUUID === 'function') return c.randomUUID();

  const bytes = new Uint8Array(16);
  if (typeof c?.getRandomValues === 'function') {
    c.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = (Math.random() * 256) | 0;
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // версия 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // вариант 10x

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'));
  return [
    hex.slice(0, 4).join(''),
    hex.slice(4, 6).join(''),
    hex.slice(6, 8).join(''),
    hex.slice(8, 10).join(''),
    hex.slice(10).join(''),
  ].join('-');
}
