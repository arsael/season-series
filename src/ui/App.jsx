import { useEffect, useRef, useState } from "react";
import { go, routeNow, statuses } from "./shared.mjs";
import { api } from "../api.js";
import {
  AlertCircle,
  ChevronDown,
  CircleCheck,
  LogOut,
  UserRound,
  X,
} from "lucide-react";
import { Loading } from "./Loading.jsx";
import { Detail } from "./Detail.jsx";
import { Editor } from "./Editor.jsx";
import { Catalog } from "./Catalog.jsx";
import { Auth } from "./Auth.jsx";

export function App() {
  const [route, setRoute] = useState(routeNow);
  const [user, setUser] = useState(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [meta, setMeta] = useState(null);
  const [auth, setAuth] = useState(false);
  const [profile, setProfile] = useState(false);
  const [revision, setRevision] = useState(0);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  useEffect(() => {
    const handler = () => {
      setRoute(routeNow());
      setProfile(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }, []);
  useEffect(() => {
    const c = new AbortController();
    api("/session", { signal: c.signal })
      .then((data) => setUser(data.user))
      .catch(() => {})
      .finally(() => {
        if (!c.signal.aborted) setSessionReady(true);
      });
    api("/meta", { signal: c.signal })
      .then(setMeta)
      .catch(() => {});
    return () => c.abort();
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  function notify(message, error = false) {
    setToast({ message, error });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4200);
  }
  const changed = (message) => {
    setRevision((v) => v + 1);
    notify(message);
  };
  const mutate = async (work, message) => {
    if (!user) {
      setAuth(true);
      return;
    }
    try {
      await work();
      changed(message);
    } catch (error) {
      if (error.status === 401) {
        setUser(null);
        setAuth(true);
      }
      notify(error.message, true);
      throw error;
    }
  };
  const save = (show, status, extra = {}) =>
    mutate(
      () =>
        api(`/me/library/${show.id}`, {
          method: "PUT",
          body: { status, ...extra },
        }),
      saveMessage(show, status, extra),
    );
  const remove = (show) =>
    mutate(
      () => api(`/me/library/${show.id}`, { method: "DELETE", body: {} }),
      "Сериал убран из коллекции",
    );
  const reaction = (show, value) =>
    mutate(
      () => api(`/me/reactions/${show.id}`, { method: "PUT", body: { value } }),
      reactionMessage(value),
    );
  async function logout() {
    try {
      await api("/auth/logout", { method: "POST", body: {} });
      setUser(null);
      setProfile(false);
      setRevision((v) => v + 1);
      notify("Вы вышли из аккаунта");
    } catch (e) {
      notify(e.message, true);
    }
  }
  const collection = route.startsWith("collection/")
    ? route.split("/")[1]
    : null;
  const detail = route.startsWith("show/");
  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("main").focus();
        }}
      >
        Перейти к содержимому
      </a>
      <AppHeader
        {...{ route, collection, user, profile, setProfile, logout, setAuth }}
      />
      <main id="main" tabIndex={-1} className="main-container">
        <AppContent
          {...{
            sessionReady,
            detail,
            route,
            collection,
            user,
            revision,
            meta,
            save,
            remove,
            reaction,
            changed,
            setAuth,
          }}
        />
      </main>
      <footer className="site-footer">
        <div>
          <span>© {new Date().getFullYear()} SEASON</span>
          <span className="footer-separator" />
          Найдите свою следующую историю
        </div>
        <div>
          <a href="https://www.tvmaze.com" target="_blank" rel="noreferrer">
            Данные и изображения: TVmaze
          </a>
          <button onClick={() => go("catalog")}>Каталог</button>
        </div>
      </footer>
      {auth && (
        <Auth
          onClose={() => setAuth(false)}
          onSuccess={(user) => {
            setUser(user);
            setRevision((v) => v + 1);
            notify(`Хорошего просмотра, ${user.name}`);
          }}
        />
      )}
      {toast && (
        <div className={`toast ${toast.error ? "error" : ""}`} role="status">
          {toast.error ? <AlertCircle size={18} /> : <CircleCheck size={18} />}
          <span>{toast.message}</span>
          <button
            aria-label="Закрыть уведомление"
            onClick={() => setToast(null)}
          >
            <X size={15} />
          </button>
        </div>
      )}
    </>
  );
}

function AppHeader({
  route,
  collection,
  user,
  profile,
  setProfile,
  logout,
  setAuth,
}) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <a href="#catalog" className="wordmark" aria-label="SEASON — главная">
          <span className="brand-symbol">s</span>SEASON
          <span className="brand-dot">.</span>
        </a>
        <nav className="main-nav" aria-label="Основная навигация">
          <a
            href="#catalog"
            className={!collection && route !== "editor" ? "active" : ""}
          >
            Каталог
          </a>
          <a href="#collection/planned" className={collection ? "active" : ""}>
            Моя коллекция
          </a>
          {user?.role === "editor" && (
            <a href="#editor" className={route === "editor" ? "active" : ""}>
              Редакторская
            </a>
          )}
        </nav>
        <div className="header-right">
          <span className="header-motto">ONE MORE GOOD STORY</span>
          {user ? (
            <div className="profile-wrap">
              <button
                className="profile-button"
                aria-expanded={profile}
                onClick={() => setProfile(!profile)}
              >
                <span className="avatar">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span>{user.name}</span>
                <ChevronDown size={14} />
              </button>
              {profile && (
                <div className="profile-menu">
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                  <button onClick={logout}>
                    <LogOut size={16} />
                    Выйти
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              className="button header-login"
              onClick={() => setAuth(true)}
            >
              <UserRound size={16} />
              Войти
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
function AppContent({
  sessionReady,
  detail,
  route,
  collection,
  user,
  revision,
  meta,
  save,
  remove,
  reaction,
  changed,
  setAuth,
}) {
  return !sessionReady ? (
    <Loading />
  ) : detail ? (
    <Detail
      slug={route.slice(5)}
      {...{ user, revision }}
      onAuth={() => setAuth(true)}
      onSave={save}
      onRemove={remove}
      onReaction={reaction}
    />
  ) : route === "editor" ? (
    <Editor
      {...{ user, revision }}
      onAuth={() => setAuth(true)}
      onChanged={changed}
    />
  ) : (
    <Catalog
      key={
        collection
          ? "collection"
          : `catalog-${location.hash.split("?")[1] || ""}`
      }
      {...{ meta, collection, user, revision }}
      onAuth={() => setAuth(true)}
      onSave={(...args) => {
        save(...args)?.catch(() => {});
      }}
      onRemove={(...args) => {
        remove(...args)?.catch(() => {});
      }}
    />
  );
}

function saveMessage(show, status, extra) {
  if (extra.note !== undefined) return "Заметка сохранена";
  if (extra.progress !== undefined) return "Прогресс обновлён";
  return `«${show.title}» · ${statuses[status].toLowerCase()}`;
}
function reactionMessage(value) {
  return {
    1: "Сохранили: вам нравится",
    [-1]: "Сохранили: вам не нравится",
    0: "Оценка убрана",
  }[value];
}
