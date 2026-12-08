import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import {
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  ThumbsUp,
} from "lucide-react";
import { plural, statuses } from "./shared.mjs";
import { ErrorState } from "./ErrorState.jsx";
import { Loading } from "./Loading.jsx";
import { ShowCard } from "./ShowCard.jsx";

export function Catalog({
  meta,
  collection,
  user,
  onAuth,
  onSave,
  onRemove,
  revision,
}) {
  const initial = new URLSearchParams(location.hash.split("?")[1] || "");
  const [filters, setFilters] = useState({
    q: initial.get("q") || "",
    genre: initial.get("genre") || "",
    sort: "recommended",
    year: "",
    rating: "",
  });
  const [debouncedQ, setDebouncedQ] = useState(filters.q);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [stats, setStats] = useState(null);
  const search = useRef(null);
  useDebouncedSearch({ filters, setDebouncedQ });
  useFirstCatalogPage({ debouncedQ, filters, collection, setPage });
  useCatalogRequest({
    debouncedQ,
    filters,
    page,
    collection,
    user,
    revision,
    retry,
    setLoading,
    setResult,
    setError,
  });
  useCollectionStats({ collection, user, revision, setStats });
  function filter(key, value) {
    setFilters((previous) => ({ ...previous, [key]: value }));
    setPage(1);
  }
  function reset() {
    setFilters({ q: "", genre: "", sort: "recommended", year: "", rating: "" });
    setPage(1);
  }
  const isDefault =
    !collection &&
    Object.values({
      q: filters.q,
      genre: filters.genre,
      year: filters.year,
      rating: filters.rating,
    }).every((value) => !value) &&
    page === 1;
  const featured = result?.items.find((s) => s.featured) || result?.items[0];
  const mainGenres = [
    "Драма",
    "Фантастика",
    "Триллер",
    "Комедия",
    "Детектив",
    "Фэнтези",
  ].filter((name) => meta?.genres.some((g) => g.name === name));
  if (collection && !user)
    return (
      <div className="collection-gate">
        <div className="eyebrow">ВАША КОЛЛЕКЦИЯ</div>
        <h1>
          Все истории.
          <br />
          <span>На своём месте.</span>
        </h1>
        <p>
          Сохраняйте то, что хочется посмотреть.
          <br />
          Возвращайтесь к тому, что понравилось.
        </p>
        <button className="button primary" onClick={onAuth}>
          <Bookmark size={18} />
          Собрать свою коллекцию
        </button>
        <div className="gate-cards" aria-hidden="true">
          <div />
          <div />
          <div />
        </div>
      </div>
    );
  return (
    <>
      {!collection && isDefault && featured && (
        <CatalogHero {...{ featured, onSave }} />
      )}
      {collection && (
        <>
          <CollectionIntro {...{ stats }} />
          <CollectionTabs {...{ collection, stats }} />
        </>
      )}
      <section className="catalog-section" aria-labelledby="catalog-title">
        <div className="catalog-heading">
          <div>
            <div className="section-label">
              {collection ? "ПОДБОРКА ДЛЯ ВАС" : "ВАША СЛЕДУЮЩАЯ ИСТОРИЯ"}
            </div>
            <h2 id="catalog-title">
              {collection
                ? statuses[collection] || "Мне нравится"
                : "Что посмотрим?"}
              <span className="result-total">{result?.total ?? "—"}</span>
            </h2>
          </div>
          <label className="search-box">
            <Search size={19} />
            <input
              ref={search}
              aria-label="Поиск сериала"
              type="search"
              value={filters.q}
              onChange={(event) => filter("q", event.target.value)}
              placeholder="Название сериала…"
            />
            <kbd>⌕</kbd>
          </label>
        </div>
        <CatalogFilters {...{ filters, filter, mainGenres }} />
        <ResultsLine {...{ loading, result, filters, filter }} />
        <CatalogResults
          {...{
            error,
            retry,
            setRetry,
            loading,
            result,
            collection,
            filters,
            reset,
            onSave,
            onRemove,
            onAuth,
            user,
          }}
        />
        {result?.total > result?.limit && (
          <CatalogPagination {...{ page, setPage, result }} />
        )}
      </section>
      <div className="catalog-bottom">
        <span className="small-wordmark">SEASON</span>
        <p>
          Лучший план на вечер —<br />
          хорошая история.
        </p>
        <button
          className="text-button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          В начало
          <ChevronDown className="up-chevron" size={16} />
        </button>
      </div>
    </>
  );
}

function CatalogHero({ featured, onSave }) {
  return (
    <section className="hero">
      <div className="hero-art" aria-hidden="true">
        <img
          className="hero-image"
          src={`/posters/${featured.id}${featured.slug === "severance" ? "-hero" : ""}.jpg`}
          alt=""
        />
        <div className="hero-image-vignette" />
        <span className="hero-vertical">ВКЛЮЧИТЕ ХОРОШУЮ ИСТОРИЮ</span>
      </div>
      <div className="hero-copy">
        <div className="eyebrow">
          <span className="lime-line" />
          СЕРИАЛ В ФОКУСЕ
        </div>
        <h1>
          Работа отдельно.
          <br />
          Жизнь — <em>тоже.</em>
        </h1>
        <div className="hero-meta">
          <span className="hero-rating">
            <Star size={14} fill="currentColor" />
            {featured.rating}
          </span>
          <strong>{featured.title}</strong>
          <span>·</span>
          <span>{featured.year}</span>
          <span>·</span>
          <span>{featured.age_limit}+</span>
        </div>
        <p>{featured.summary}</p>
        <div className="hero-actions">
          <a className="button primary" href={`#show/${featured.slug}`}>
            <Play size={17} fill="currentColor" />О сериале
          </a>
          <button
            className="button glass"
            onClick={() => onSave(featured, "planned")}
          >
            <Plus size={19} />
            Буду смотреть
          </button>
        </div>
      </div>
      <div className="hero-footer">
        <span>
          <span className="hero-indicator" />
          ВЫБОР SEASON
        </span>
        <span>Истории, которые остаются с вами</span>
      </div>
    </section>
  );
}
function CollectionIntro({ stats }) {
  return (
    <div className="page-intro collection-intro">
      <div>
        <div className="eyebrow">ЛИЧНОЕ ПРОСТРАНСТВО</div>
        <h1>
          Моя коллекция<span className="lime-period">.</span>
        </h1>
        <p>Хорошая история всегда под рукой.</p>
      </div>
      <div className="collection-summary">
        <div>
          <strong>
            {Object.values(stats?.statuses || {}).reduce(
              (sum, s) => sum + s.count,
              0,
            )}
          </strong>
          <span>в коллекции</span>
        </div>
        <div>
          <strong>
            {Object.values(stats?.statuses || {}).reduce(
              (sum, s) => sum + (s.episodes || 0),
              0,
            )}
          </strong>
          <span>эпизодов позади</span>
        </div>
      </div>
    </div>
  );
}
function CollectionTabs({ collection, stats }) {
  return (
    <nav className="collection-tabs" aria-label="Разделы коллекции">
      {Object.entries(statuses).map(([key, label]) => (
        <a
          href={`#collection/${key}`}
          className={collection === key ? "active" : ""}
          key={key}
        >
          {label}
          <span>{stats?.statuses[key]?.count || 0}</span>
        </a>
      ))}
      <a
        href="#collection/liked"
        className={collection === "liked" ? "active" : ""}
      >
        <ThumbsUp size={15} />
        Нравится<span>{stats?.liked || 0}</span>
      </a>
    </nav>
  );
}
function CatalogFilters({ filters, filter, mainGenres }) {
  return (
    <div className="filter-bar">
      <div className="genre-chips">
        <button
          className={!filters.genre ? "active" : ""}
          onClick={() => filter("genre", "")}
        >
          Все жанры
        </button>
        {mainGenres.map((genre) => (
          <button
            key={genre}
            className={filters.genre === genre ? "active" : ""}
            onClick={() => filter("genre", genre)}
          >
            {genre}
          </button>
        ))}
      </div>
      <div className="filter-selects">
        <label className="select-wrap">
          <span className="sr-only">Минимальный год</span>
          <select
            aria-label="Минимальный год"
            value={filters.year}
            onChange={(event) => filter("year", event.target.value)}
          >
            <option value="">Любой год</option>
            <option value="2023">С 2023</option>
            <option value="2020">С 2020</option>
            <option value="2015">С 2015</option>
            <option value="2010">С 2010</option>
          </select>
          <ChevronDown size={14} />
        </label>
        <label className="select-wrap">
          <Star size={14} />
          <span className="sr-only">Минимальный рейтинг</span>
          <select
            aria-label="Минимальный рейтинг"
            value={filters.rating}
            onChange={(event) => filter("rating", event.target.value)}
          >
            <option value="">Любой рейтинг</option>
            <option value="8">От 8</option>
            <option value="9">От 9</option>
          </select>
          <ChevronDown size={14} />
        </label>
      </div>
    </div>
  );
}
function ResultsLine({ loading, result, filters, filter }) {
  return (
    <div className="results-line">
      <span>
        {loading
          ? "Ищем подходящие истории…"
          : plural(result?.total || 0, "сериал", "сериала", "сериалов")}
        {filters.genre ? ` · ${filters.genre}` : ""}
      </span>
      <label className="sort-select">
        <SlidersHorizontal size={14} />
        <select
          aria-label="Сортировка"
          value={filters.sort}
          onChange={(event) => filter("sort", event.target.value)}
        >
          <option value="recommended">Выбор SEASON</option>
          <option value="rating">По рейтингу</option>
          <option value="newest">Сначала новые</option>
          <option value="title">По названию</option>
        </select>
        <ChevronDown size={13} />
      </label>
    </div>
  );
}
function CatalogPagination({ page, setPage, result }) {
  return (
    <div className="pagination">
      <button
        className="button secondary"
        disabled={page === 1}
        onClick={() => {
          setPage(page - 1);
          document.getElementById("catalog-title").scrollIntoView();
        }}
      >
        <ChevronLeft size={17} />
        Назад
      </button>
      <span>
        {page} / {Math.ceil(result.total / result.limit)}
      </span>
      <button
        className="button secondary"
        disabled={page >= Math.ceil(result.total / result.limit)}
        onClick={() => {
          setPage(page + 1);
          document.getElementById("catalog-title").scrollIntoView();
        }}
      >
        Дальше
        <ChevronRight size={17} />
      </button>
    </div>
  );
}
function CatalogResults({
  error,
  retry,
  setRetry,
  loading,
  result,
  collection,
  filters,
  reset,
  onSave,
  onRemove,
  onAuth,
  user,
}) {
  return error ? (
    <ErrorState message={error} onRetry={() => setRetry(retry + 1)} />
  ) : loading ? (
    <Loading cards />
  ) : !result?.items.length ? (
    <CatalogEmpty {...{ collection, filters, reset }} />
  ) : (
    <div className="show-grid">
      {result.items.map((show) => (
        <ShowCard key={show.id} {...{ show, onSave, onRemove, onAuth, user }} />
      ))}
    </div>
  );
}

function useDebouncedSearch({ filters, setDebouncedQ }) {
  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedQ(filters.q), 220);
    return () => clearTimeout(timeout);
  }, [filters.q, setDebouncedQ]);
}
function useFirstCatalogPage({ debouncedQ, filters, collection, setPage }) {
  useEffect(() => {
    setPage(1);
  }, [
    debouncedQ,
    filters.genre,
    filters.year,
    filters.rating,
    filters.sort,
    collection,
    setPage,
  ]);
}
function useCatalogRequest({
  debouncedQ,
  filters,
  page,
  collection,
  user,
  revision,
  retry,
  setLoading,
  setResult,
  setError,
}) {
  useEffect(() => {
    const controller = new AbortController();
    if (collection && !user) {
      setLoading(false);
      setResult(null);
      return () => controller.abort();
    }
    const params = new URLSearchParams({
      q: debouncedQ,
      genre: filters.genre,
      sort: filters.sort,
      year: filters.year,
      rating: filters.rating,
      page: String(page),
      limit: "18",
      collection: collection || "all",
    });
    setLoading(true);
    setError("");
    api(`/catalog?${params}`, { signal: controller.signal })
      .then(setResult)
      .catch((error) => {
        if (error.name !== "AbortError") setError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [
    debouncedQ,
    filters.genre,
    filters.sort,
    filters.year,
    filters.rating,
    page,
    collection,
    user,
    revision,
    retry,
    setError,
    setLoading,
    setResult,
  ]);
}
function useCollectionStats({ collection, user, revision, setStats }) {
  useEffect(() => {
    if (!collection || !user) return;
    const c = new AbortController();
    api("/me/stats", { signal: c.signal })
      .then(setStats)
      .catch(() => {});
    return () => c.abort();
  }, [collection, user, revision, setStats]);
}

function CatalogEmpty({ collection, filters, reset }) {
  const newCollection = collection && !filters.q && !filters.genre;
  return (
    <div className="empty-state">
      <div className="empty-icon">{collection ? <Bookmark /> : <Search />}</div>
      <h2>
        {newCollection
          ? "Здесь начинается ваша подборка"
          : "История пока не нашлась"}
      </h2>
      <p>
        {newCollection
          ? "Добавьте сериал из каталога — и он появится здесь."
          : "Попробуйте другое название или измените фильтры."}
      </p>
      {newCollection ? (
        <a className="button secondary" href="#catalog">
          Открыть каталог
        </a>
      ) : (
        <button className="button secondary" onClick={reset}>
          Сбросить фильтры
        </button>
      )}
    </div>
  );
}
