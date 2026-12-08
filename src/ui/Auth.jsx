import { useState } from "react";
import { api } from "../api.js";
import { Modal } from "./Modal.jsx";
import { AlertCircle, LoaderCircle } from "lucide-react";

export function Auth({ onClose, onSuccess }) {
  const [mode, setMode] = useState("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event, demo = false) {
    event?.preventDefault();
    setError("");
    setBusy(true);
    try {
      const body = demo
        ? { email: "viewer@season.example", password: "SeasonDemo2026!" }
        : Object.fromEntries(new FormData(event.currentTarget));
      const result = await api(`/auth/${demo ? "login" : mode}`, {
        method: "POST",
        body,
      });
      onSuccess(result.user);
      onClose();
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={mode === "login" ? "С возвращением" : "Ваша следующая история"}
      onClose={onClose}
    >
      <p className="muted auth-intro">
        Сохраняйте сериалы, отмечайте просмотренное и собирайте свою коллекцию.
      </p>
      <div className="segmented">
        <button
          className={mode === "login" ? "active" : ""}
          onClick={() => {
            setMode("login");
            setError("");
          }}
        >
          Войти
        </button>
        <button
          className={mode === "register" ? "active" : ""}
          onClick={() => {
            setMode("register");
            setError("");
          }}
        >
          Создать аккаунт
        </button>
      </div>
      <form onSubmit={submit} className="form-stack">
        {mode === "register" && (
          <label>
            Имя
            <input
              name="name"
              autoComplete="nickname"
              required
              minLength={2}
              maxLength={60}
              placeholder="Как к вам обращаться"
            />
          </label>
        )}
        <label>
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
          />
        </label>
        <label>
          Пароль
          <input
            name="password"
            type="password"
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            required
            minLength={mode === "register" ? 10 : 1}
            maxLength={128}
            placeholder={
              mode === "register" ? "Не менее 10 символов" : "Ваш пароль"
            }
          />
        </label>
        {error && (
          <div className="inline-error" role="alert">
            <AlertCircle size={17} />
            {error}
          </div>
        )}
        <button disabled={busy} className="button primary full" type="submit">
          {busy ? <LoaderCircle className="spin" size={18} /> : null}
          {mode === "login" ? "Войти в SEASON" : "Создать аккаунт"}
        </button>
      </form>
      <div className="or-line">
        <span>или просто познакомьтесь</span>
      </div>
      <button
        className="button secondary full"
        disabled={busy}
        onClick={() => submit(null, true)}
      >
        Попробовать демо
      </button>
      <p className="tiny muted auth-footnote">
        Демо-профиль общий для посетителей. Для своей коллекции создайте
        отдельный аккаунт.
      </p>
    </Modal>
  );
}
