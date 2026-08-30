// Шапка экрана: заголовок по центру, по кнопке с каждой стороны. Порт связки
// navigationTitle / navigationSubtitle / toolbar.

export default function Nav({ title, subtitle, leading, trailing }) {
  return (
    <div className="nav">
      <div className="nav__side">{leading}</div>
      <div>
        <div className="nav__title">{title}</div>
        {subtitle ? <div className="nav__subtitle">{subtitle}</div> : null}
      </div>
      <div className="nav__side nav__side--end">{trailing}</div>
    </div>
  );
}
