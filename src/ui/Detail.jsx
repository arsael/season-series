import { useEffect, useState } from "react";
import { api } from "../api.js";
import { ErrorState } from "./ErrorState.jsx";
import { Loading } from "./Loading.jsx";
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  Plus,
  Star,
  ThumbsDown,
  ThumbsUp,
  UserRound,
  X,
} from "lucide-react";
import { Poster } from "./Poster.jsx";
import { plural, statuses } from "./shared.mjs";

export function Detail({
  slug,
  user,
  onAuth,
  onSave,
  onRemove,
  onReaction,
  revision,
}) {
  const [show, setShow] = useState(null);
  const [error, setError] = useState("");
  const [season, setSeason] = useState(1);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [savedNote, setSavedNote] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    setError("");
    api(`/shows/${slug}`, { signal: c.signal })
      .then((show) => {
        setShow(show);
        setNote(show.library?.note || "");
      })
      .catch((error) => {
        if (error.name !== "AbortError") setError(error.message);
      });
    return () => c.abort();
  }, [slug, user, revision, retry]);
  useEffect(() => {
    setShow(null);
    setSeason(1);
    window.scrollTo(0, 0);
  }, [slug]);
  if (error)
    return <ErrorState message={error} onRetry={() => setRetry(retry + 1)} />;
  if (!show) return <Loading />;
  const selected =
    show.seasons.find((s) => s.number === season) || show.seasons[0];
  const offset = show.seasons
    .filter((s) => s.number < (selected?.number || 1))
    .reduce((sum, s) => sum + s.episodes.length, 0);
  const progress = show.library?.progress || 0;
  async function action(work) {
    if (!user) {
      onAuth();
      return;
    }
    setBusy(true);
    try {
      await work();
    } catch {
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <a className="back-link" href="#catalog">
        <ChevronLeft size={17} />В каталог
      </a>
      <section className="detail-top">
        <div className="detail-poster">
          <Poster show={show} />
          <a
            href={show.source_url}
            target="_blank"
            rel="noreferrer"
            className="source-link"
          >
            Сведения о сериале · TVmaze
          </a>
        </div>
        <div className="detail-copy">
          <div className="eyebrow">
            {show.status === "ended"
              ? "ЗАВЕРШЁННАЯ ИСТОРИЯ"
              : show.status === "upcoming"
                ? "СКОРО НА ЭКРАНАХ"
                : "ИСТОРИЯ ПРОДОЛЖАЕТСЯ"}
          </div>
          <h1>{show.title}</h1>
          <p className="original-title">{show.original_title}</p>
          <div className="detail-meta">
            <span className="hero-rating">
              <Star size={15} fill="currentColor" />
              {show.rating || "—"}
            </span>
            <span>{show.year}</span>
            <span>
              {plural(show.season_count, "сезон", "сезона", "сезонов")}
            </span>
            <span>~{show.runtime} мин</span>
            <span className="age-badge">{show.age_limit}+</span>
          </div>
          <div className="detail-genres">
            {show.genres.map((genre) => (
              <a
                key={genre}
                href={`#catalog?genre=${encodeURIComponent(genre)}`}
              >
                {genre}
              </a>
            ))}
          </div>
          <p className="detail-summary">{show.summary}</p>
          <div className="detail-actions">
            <label className="button primary status-select">
              <Bookmark size={17} />
              <select
                aria-label="Статус в моей коллекции"
                value={show.library?.status || ""}
                disabled={busy}
                onChange={(event) =>
                  action(() => onSave(show, event.target.value))
                }
              >
                <option value="" disabled>
                  В мою коллекцию
                </option>
                {Object.entries(statuses).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              <ChevronDown size={17} />
            </label>
            <button
              aria-pressed={show.reaction === 1}
              aria-label="Мне нравится"
              className={`reaction-button ${show.reaction === 1 ? "active" : ""}`}
              disabled={busy}
              onClick={() =>
                action(() => onReaction(show, show.reaction === 1 ? 0 : 1))
              }
            >
              <ThumbsUp size={20} />
            </button>
            <button
              aria-pressed={show.reaction === -1}
              aria-label="Мне не нравится"
              className={`reaction-button ${show.reaction === -1 ? "active" : ""}`}
              disabled={busy}
              onClick={() =>
                action(() => onReaction(show, show.reaction === -1 ? 0 : -1))
              }
            >
              <ThumbsDown size={20} />
            </button>
            {show.library && (
              <button
                className="icon-button remove-library"
                aria-label="Убрать из коллекции"
                disabled={busy}
                onClick={() => action(() => onRemove(show))}
              >
                <X size={19} />
              </button>
            )}
          </div>
          {show.library && (
            <div className="progress-block">
              <div>
                <span>Ваш прогресс</span>
                <strong>
                  {progress} из {show.episode_count} эпизодов
                </strong>
              </div>
              <div className="progress-track">
                <span
                  style={{
                    width: `${show.episode_count ? Math.min(100, (progress / show.episode_count) * 100) : 0}%`,
                  }}
                />
              </div>
            </div>
          )}
          <div className="detail-facts">
            <div>
              <span>Год начала</span>
              <strong>{show.year}</strong>
            </div>
            <div>
              <span>Сезонов</span>
              <strong>{show.season_count}</strong>
            </div>
            <div>
              <span>Эпизодов в каталоге</span>
              <strong>{show.episode_count}</strong>
            </div>
          </div>
        </div>
      </section>
      <div className="detail-lower">
        <section className="episodes-section">
          <div className="section-label">ЕЩЁ ОДНА СЕРИЯ?</div>
          <h2>По сезонам</h2>
          <div className="season-tabs" role="tablist" aria-label="Сезоны">
            {show.seasons.map((s) => (
              <button
                role="tab"
                aria-selected={selected?.number === s.number}
                key={s.number}
                className={selected?.number === s.number ? "active" : ""}
                onClick={() => setSeason(s.number)}
              >
                Сезон {s.number}
                <span>{s.episodes.length}</span>
              </button>
            ))}
          </div>
          <div
            className="episode-list"
            role="tabpanel"
            aria-label={`Сезон ${selected?.number}`}
          >
            {selected?.episodes.map((episode, index) => {
              const viewed = offset + index + 1 <= progress;
              return (
                <button
                  key={episode.id}
                  className={`episode-row ${viewed ? "viewed" : ""}`}
                  disabled={busy}
                  onClick={() =>
                    action(() =>
                      onSave(show, "watching", {
                        progress: viewed ? offset + index : offset + index + 1,
                      }),
                    )
                  }
                  aria-label={`${viewed ? "Отменить просмотр до" : "Отметить просмотр до"} серии ${episode.number}: ${episode.name}`}
                >
                  <span className="episode-number">
                    {String(episode.number).padStart(2, "0")}
                  </span>
                  <div>
                    <strong>{episode.name}</strong>
                    <span>
                      {new Date(episode.airdate).toLocaleDateString("ru-RU", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}{" "}
                      · {episode.runtime} мин
                    </span>
                  </div>
                  <span className="episode-check">
                    {viewed ? <Check size={17} /> : <Plus size={17} />}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="muted tiny">
            Отметка серии сохраняет просмотр до неё включительно.
          </p>
        </section>
        <aside className="note-panel">
          <div className="section-label">НА ПАМЯТЬ</div>
          <h2>Личная заметка</h2>
          <p>Что зацепило, на чём остановились или с кем хочется посмотреть.</p>
          <label>
            <span className="sr-only">Заметка о сериале</span>
            <textarea
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
                setSavedNote(false);
              }}
              maxLength={500}
              placeholder="Здесь будет ваша заметка…"
              rows={6}
            />
          </label>
          <div className="note-footer">
            <span>{note.length}/500</span>
            <button
              className="button secondary"
              disabled={busy}
              onClick={() =>
                action(async () => {
                  await onSave(show, show.library?.status || "planned", {
                    note,
                  });
                  setSavedNote(true);
                })
              }
            >
              {savedNote ? (
                <>
                  <Check size={15} />
                  Сохранено
                </>
              ) : (
                "Сохранить"
              )}
            </button>
          </div>
          <div className="privacy-note">
            <UserRound size={16} />
            <span>Заметка доступна только в вашем аккаунте.</span>
          </div>
        </aside>
      </div>
    </>
  );
}
