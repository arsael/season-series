import { useEffect, useState } from "react";
import { api } from "../api.js";
import { Check, LoaderCircle, Pencil, UserRound } from "lucide-react";
import { Loading } from "./Loading.jsx";
import { Modal } from "./Modal.jsx";

export function Editor({ user, onAuth, revision, onChanged }) {
  const [shows, setShows] = useState(null);
  const [error, setError] = useState("");
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (user?.role !== "editor") return;
    const c = new AbortController();
    api("/editor/shows", { signal: c.signal })
      .then((data) => setShows(data.items))
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => c.abort();
  }, [user, revision]);
  if (!user)
    return (
      <div className="empty-state">
        <h1>Редакторская</h1>
        <p>Войдите в аккаунт редактора каталога.</p>
        <button className="button primary" onClick={onAuth}>
          Войти
        </button>
      </div>
    );
  if (user.role !== "editor")
    return (
      <div className="empty-state">
        <div className="empty-icon">
          <UserRound />
        </div>
        <h1>Здесь работают редакторы</h1>
        <p>Ваш аккаунт позволяет собирать коллекцию и оценивать сериалы.</p>
        <a className="button secondary" href="#catalog">
          В каталог
        </a>
      </div>
    );
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const body = Object.fromEntries(new FormData(event.currentTarget));
      body.age_limit = Number(body.age_limit);
      await api(`/editor/shows/${edit.id}`, { method: "PATCH", body });
      setEdit(null);
      onChanged("Карточка обновлена");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-intro">
        <div className="eyebrow">ЗА КАДРОМ</div>
        <h1>
          Редакторская<span className="lime-period">.</span>
        </h1>
        <p>Точные названия и хорошие описания помогают находить истории.</p>
      </div>
      {error && !edit && (
        <div className="inline-error" role="alert">
          {error}
        </div>
      )}
      {!shows ? (
        <Loading />
      ) : (
        <div className="editor-table">
          <div className="editor-row editor-head">
            <span>Сериал</span>
            <span>Год</span>
            <span>Возраст</span>
            <span>Действие</span>
          </div>
          {shows.map((show) => (
            <div key={show.id} className="editor-row">
              <div className="editor-title">
                <img src={show.image_url} alt="" />
                <div>
                  <strong>{show.title}</strong>
                  <span>{show.original_title}</span>
                </div>
              </div>
              <span>{show.year}</span>
              <span>{show.age_limit}+</span>
              <button
                className="button secondary"
                onClick={() => {
                  setEdit(show);
                  setError("");
                }}
              >
                <Pencil size={15} />
                Изменить
              </button>
            </div>
          ))}
        </div>
      )}
      {edit && (
        <Modal title="Редактировать сериал" onClose={() => setEdit(null)} wide>
          <form className="form-stack" onSubmit={save}>
            <label>
              Название
              <input
                name="title"
                defaultValue={edit.title}
                required
                maxLength={120}
              />
            </label>
            <label>
              Описание
              <textarea
                name="summary"
                defaultValue={edit.summary}
                required
                minLength={20}
                maxLength={2000}
                rows={6}
              />
            </label>
            <label>
              Возрастной рейтинг
              <select name="age_limit" defaultValue={edit.age_limit}>
                {[0, 6, 12, 16, 18].map((age) => (
                  <option key={age} value={age}>
                    {age}+
                  </option>
                ))}
              </select>
            </label>
            {error && (
              <div className="inline-error" role="alert">
                {error}
              </div>
            )}
            <div className="modal-actions">
              <button
                className="button secondary"
                type="button"
                onClick={() => setEdit(null)}
              >
                Отмена
              </button>
              <button className="button primary" disabled={busy}>
                {busy ? (
                  <LoaderCircle className="spin" size={17} />
                ) : (
                  <Check size={17} />
                )}
                Сохранить изменения
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
