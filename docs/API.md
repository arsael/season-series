# Контракт HTTP API

Базовый адрес: `https://retired.invalid/api`. JSON-контракт описан также в [openapi.json](openapi.json). Тело успешного ответа — `{ "data": ... }`; ошибка обычно содержит `{ "error": { "code", "message", "requestId" } }`. Ошибка входа имеет HTTP 401 и `{ "data": { "loginError": "Неверный email или пароль" } }`. Сессионная cookie — HttpOnly, SameSite=Lax, Secure на HTTPS, срок семь дней; токен в БД хранится в виде SHA-256.

| Метод и путь                 | Доступ                       | Назначение                                                   |
| ---------------------------- | ---------------------------- | ------------------------------------------------------------ |
| GET /health                  | Любой                        | Состояние PostgreSQL и имя ограниченной роли                 |
| GET /meta                    | Любой                        | Жанры с количеством сериалов, общая статистика               |
| GET /catalog                 | Любой / сессия для коллекции | Каталог, фильтры, сортировка, пагинация                      |
| GET /shows/{slug}            | Любой                        | Сериал, жанры, сезоны/эпизоды, собственная коллекция/реакция |
| GET /session                 | Любой                        | Текущий user или null                                        |
| POST /auth/register          | Любой                        | Создать viewer, открыть сессию; HTTP 201                     |
| POST /auth/login             | Любой                        | Проверить пароль и открыть сессию                            |
| POST /auth/logout            | Любой                        | Удалить серверную сессию и cookie                            |
| GET /me/stats                | Зритель/редактор             | Собственные количества по статусам, лайкам/дизлайкам         |
| PUT /me/library/{showId}     | Зритель/редактор             | Создать/изменить собственный статус, прогресс, заметку       |
| DELETE /me/library/{showId}  | Зритель/редактор             | Убрать сериал из своей коллекции                             |
| PUT /me/reactions/{showId}   | Зритель/редактор             | Установить +1/-1 либо удалить реакцию значением 0            |
| GET /editor/shows            | Только editor                | Каталог для редактирования                                   |
| PATCH /editor/shows/{showId} | Только editor                | Изменить title, summary, age_limit                           |

Фильтры `/catalog`: `q` ≤ 100 символов; `genre` — название; `year` 1900–2100; `rating` — целое 0–10; `status` running/ended/upcoming; `collection` all/planned/watching/completed/dropped/liked/disliked; `sort` recommended/rating/newest/title; `page` ≥ 1 и ≤ 10000; `limit` 1–60, по умолчанию 18. Значения поиска передаются параметрами SQL, `%`/`_` экранируются как буквальные символы.

```http
GET /api/catalog?q=Severance&sort=rating&limit=5&page=1
```

```json
{
  "data": {
    "items": [{ "id": 44933, "slug": "severance", "title": "Разделение" }],
    "total": 1,
    "page": 1,
    "limit": 5
  }
}
```

Ответ здесь сокращён: реальный item содержит метаданные, жанры, количество эпизодов, собственные library/reaction либо null. Полные реальные ответы сохранены в `evidence/deployed-api.json`.

```http
POST /api/auth/login
Content-Type: application/json
Origin: https://retired.invalid

{"email":"viewer@season.example","password":"SeasonDemo2026!"}
```

После успешного входа браузер сохраняет cookie; регистрация дополнительно принимает `name` длиной 2–60 и пароль длиной 10–128. Роль редактора через регистрацию присвоить нельзя.

```http
PUT /api/me/library/44933
Content-Type: application/json

{"status":"watching","progress":3,"note":"Демо: остановился на третьей серии."}
```

Если progress/note не переданы, UPSERT сохраняет прежние значения. Значение completed заполняет прогресс общим числом эпизодов. Пользователь не выбирается через тело запроса — только из действующей сессии.

```http
PUT /api/me/reactions/44933
Content-Type: application/json

{"value":1}
```

```http
PATCH /api/editor/shows/44933
Content-Type: application/json

{"title":"Разделение","summary":"Описание длиной от 20 до 2000 символов.","age_limit":18}
```

Управляемые коды: 400 — неверный формат/диапазон; 401 — нет сессии/неверный пароль; 403 — роль/Origin; 404 — отсутствующая запись; 409 — конфликт уникальности; 413 — тело больше 32 KB; 415 — ожидается application/json; 422 — нарушение CHECK, например прогресс больше количества эпизодов; 429 — превышено число неуспешных входов. Внутренние ошибки 500 не возвращают SQL, пароль или stack trace клиенту; requestId связывает ответ с журналом.

> The obsolete deployment address in this historical revision has been redacted. See the latest revision for the working site.
