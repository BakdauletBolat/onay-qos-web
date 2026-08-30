// Порт extension Double из DesignSystem.swift.

/** Граммы читаются целыми, если только значение не настолько мало, что
 *  десятая доля что-то несёт: макет показывает и «109», и «17.5». */
export function gramsText(value) {
  return value < 20 && value !== Math.round(value)
    ? value.toFixed(1)
    : String(Math.round(value));
}

export function kcalText(value) {
  return String(Math.round(value));
}

export const round = (value) => Math.round(value);
