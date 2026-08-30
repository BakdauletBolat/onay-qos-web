// Свайп-удаление на указателях.
//
// В iOS это .swipeActions, встроенный в список. В вебе жеста нет, и он менее
// очевиден, поэтому удалить можно двумя способами: увести строку влево или
// нажать кнопку в раскрытой строке. Второй путь не украшение — он же и
// единственный доступный с клавиатуры.
//
// Жест ведёт transform, а не left/width: тянущийся палец не должен пересчитывать
// раскладку. Порог берётся на половине ширины кнопки, дальше строка защёлкивается.

import { useRef, useState } from 'react';
import { L } from '../i18n/index.js';
import { tapSoft } from '../lib/haptics.js';

const WIDTH = 88;

export default function SwipeRow({ onDelete, children }) {
  const [offset, setOffset] = useState(0);
  const [settling, setSettling] = useState(false);
  const start = useRef(null);
  const axis = useRef(null);

  const down = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    start.current = { x: event.clientX, y: event.clientY, from: offset };
    axis.current = null;
    setSettling(false);
  };

  const move = (event) => {
    if (!start.current) return;
    const dx = event.clientX - start.current.x;
    const dy = event.clientY - start.current.y;

    // Ось решается один раз за жест: пока непонятно, тянут строку или страницу,
    // перехватывать нельзя — иначе свайп ворует вертикальный скролл.
    if (axis.current === null) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      axis.current = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (axis.current === 'x') event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (axis.current !== 'x') return;

    // Влево — до ширины кнопки, вправо — с сопротивлением: тянуть строку в
    // пустоту незачем, но и упираться в стену неприятно.
    const next = start.current.from + dx;
    setOffset(next > 0 ? next * 0.25 : Math.max(next, -WIDTH * 1.3));
  };

  const up = () => {
    if (!start.current) return;
    const opened = offset < -WIDTH / 2;
    start.current = null;
    setSettling(true);
    setOffset(opened ? -WIDTH : 0);
  };

  const remove = () => {
    tapSoft();
    onDelete();
  };

  return (
    <div className="swipe">
      <button className="swipe__delete" onClick={remove} tabIndex={offset < -8 ? 0 : -1} aria-hidden={offset > -8}>
        {L('Удалить')}
      </button>
      <div
        className={`swipe__content${settling ? ' swipe__content--settling' : ''}`}
        style={{ transform: `translate3d(${offset}px,0,0)` }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        {children}
      </div>
    </div>
  );
}
