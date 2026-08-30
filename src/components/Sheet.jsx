// Нижняя шторка. В iOS это .sheet; здесь — слой над экраном, который
// закрывается по фону, по Escape и аппаратной кнопкой «назад».
//
// Про «назад» отдельно: без этого первое, что делает человек на Android, чтобы
// убрать шторку, выкидывает его из приложения. Открытие кладёт в историю
// фиктивную запись, закрытие её снимает — так шторка ведёт себя как экран, не
// будучи маршрутом.

import { useEffect } from 'react';

export default function Sheet({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);

    window.history.pushState({ sheet: true }, '');
    const onPop = () => onClose();
    window.addEventListener('popstate', onPop);

    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onPop);
      // Если шторку закрыли не кнопкой «назад», наша запись всё ещё в истории —
      // снимаем её, иначе следующее «назад» не сделает ничего видимого.
      if (window.history.state?.sheet) window.history.back();
    };
  }, [onClose]);

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet__grip" />
        {title ? <div className="sheet__title">{title}</div> : null}
        {children}
      </div>
    </>
  );
}
