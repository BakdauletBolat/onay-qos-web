// Самый первый экран, показываемый один раз до онбординга. Всё на нём
// двуязычно намеренно: выбранного языка ещё нет, и заголовок на одном из двух
// был бы нечитаем для половины тех, кто его увидит. Варианты называют себя
// сами — эта часть не переводится никогда. Порт LanguagePickerView.swift.

import { useState } from 'react';
import { languageStore, LANGUAGES, confirmLanguage } from '../i18n/index.js';
import { BrandLockup } from '../ds/index.jsx';
import { Check } from '../ds/icons.jsx';

export default function LanguagePicker() {
  // Держится локально, чтобы экран не перебирал перевод под пальцем, пока
  // человек ещё выбирает. Фиксируется на «Далее».
  const [selection, setSelection] = useState(() => languageStore.get().lang);

  return (
    <div style={{ display: 'grid', gridTemplateRows: '1fr auto', height: '100%', overflow: 'hidden' }}>
      <div className="screen gutter" style={{ paddingTop: 'calc(var(--safe-t) + var(--content-top))' }}>
        <div style={{ paddingBottom: 'var(--section-gap)' }}><BrandLockup /></div>

        <h1 className="t32 w-bold" style={{ whiteSpace: 'pre-line', lineHeight: 1.15 }}>
          {'Выберите язык\nТілді таңдаңыз'}
        </h1>
        <p className="t13 c-2" style={{ whiteSpace: 'pre-line', paddingTop: 6, lineHeight: 1.45 }}>
          {'Его можно поменять в разделе «Я»\nОны «Мен» бөлімінде өзгертуге болады'}
        </p>

        <div className="choices" style={{ paddingTop: 'var(--section-gap)' }}>
          {LANGUAGES.map(({ id, endonym }) => (
            <button
              key={id}
              type="button"
              className={`choice${selection === id ? ' choice--on' : ''}`}
              style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', textAlign: 'left' }}
              onClick={() => setSelection(id)}
              aria-pressed={selection === id}
              lang={id}
            >
              <span className="t14 w-semibold">{endonym}</span>
              {selection === id ? <Check size={14} /> : null}
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: 'var(--screen-pad)', paddingBottom: 'calc(var(--screen-pad) + var(--safe-b))' }}>
        <button
          type="button"
          className="btn btn--primary btn--wide"
          onClick={() => confirmLanguage(selection)}
        >
          Далее · Әрі қарай
        </button>
      </div>
    </div>
  );
}
