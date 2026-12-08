import { LoaderCircle } from "lucide-react";

export function Loading({ cards = false }) {
  return cards ? (
    <div className="show-grid skeletons" aria-label="Загружаем каталог">
      {Array.from({ length: 6 }, (_, i) => (
        <div className="skeleton-card" key={i}>
          <div />
          <span />
          <small />
        </div>
      ))}
    </div>
  ) : (
    <div className="page-loading" role="status">
      <LoaderCircle className="spin" />
      Загружаем историю…
    </div>
  );
}
