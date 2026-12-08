import { useEffect, useRef, useState } from "react";
import { statusIcons, statuses } from "./shared.mjs";
import { Plus, Star } from "lucide-react";
import { Poster } from "./Poster.jsx";
import { SaveMenu } from "./SaveMenu.jsx";

export function ShowCard({ show, onSave, onRemove, onAuth, user }) {
  const [menu, setMenu] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!menu) return;
    const outside = (event) => {
      if (!ref.current?.contains(event.target)) setMenu(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") setMenu(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);
  const Icon = show.library ? statusIcons[show.library.status] : Plus;
  return (
    <article className="show-card">
      <div className="cover-wrap">
        <a
          href={`#show/${show.slug}`}
          className="cover-link"
          aria-label={`Открыть сериал «${show.title}»`}
        >
          <Poster show={show} />
          <div className="cover-shade" />
          <div className="cover-bottom">
            <span className="rating">
              <Star size={12} fill="currentColor" />
              {show.rating || "—"}
            </span>
            <span>{show.age_limit}+</span>
          </div>
        </a>
        <div className="save-wrap" ref={ref}>
          <button
            aria-expanded={menu}
            aria-haspopup="menu"
            aria-label={`${show.library ? "Изменить список" : "Сохранить"}: ${show.title}`}
            className={`save-circle ${show.library ? "saved" : ""}`}
            onClick={() => (user ? setMenu(!menu) : onAuth())}
          >
            <Icon size={19} />
          </button>
          {menu && (
            <SaveMenu
              show={show}
              onSave={onSave}
              onRemove={onRemove}
              onClose={() => setMenu(false)}
            />
          )}
        </div>
        {show.library && (
          <span className="saved-label">{statuses[show.library.status]}</span>
        )}
      </div>
      <a className="show-title" href={`#show/${show.slug}`}>
        {show.title}
      </a>
      <div className="show-subtitle">
        {show.year}
        <span>·</span>
        {show.genres[0] || "Сериал"}
      </div>
    </article>
  );
}
