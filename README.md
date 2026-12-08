# SEASON

[![CI](https://github.com/arsael/season-series/actions/workflows/ci.yml/badge.svg)](https://github.com/arsael/season-series/actions/workflows/ci.yml)
[![Maintainability](https://qlty.sh/gh/arsael/projects/season-series/maintainability.svg)](https://qlty.sh/gh/arsael/projects/season-series)

SEASON помогает выбрать сериал и сохранить личную коллекцию: что посмотреть, что уже смотрите и на какой серии остановились. Поиск понимает русское и оригинальное название; каталог можно отфильтровать по жанру, году и рейтингу. В карточке доступны сезоны, прогресс, заметка и реакция, а редактор может изменять сведения о сериале. Проект развивает учебное API из [Test-Driven Development with Node, Postgres and Knex](https://mherman.org/blog/test-driven-development-with-node/), выбранное из [Project Based Learning → Node.js](https://github.com/practical-tutorials/project-based-learning#nodejs).

[Открыть сайт](https://season-series-arsael-ovvl.onreza.app/) · [Технический паспорт](docs/PASSPORT.md) · [Соответствие функций](docs/TRACEABILITY.md)

## Стек

- Frontend: JavaScript, React 19, Vite, CSS, Lucide, локальный Manrope.
- Backend: Node.js 24 / Express 5; облачный сервер в ONREZA.
- База: PostgreSQL 17, Knex migrations, SQL и PL/pgSQL; Supabase Free, серверный TLS-пул pg.
- Проверка: Node test runner, Supertest, ESLint, Prettier, GitHub Actions.

## Демонстрационные доступы

| Роль     | Login                   | Password          |
| -------- | ----------------------- | ----------------- |
| Зритель  | `viewer@season.example` | `SeasonDemo2026!` |
| Редактор | `editor@season.example` | `SeasonDemo2026!` |

Это общие синтетические профили. Кнопка «Попробовать демо» входит зрителем; личные данные в демо добавлять не следует. Для независимой коллекции есть регистрация.

## Локальный запуск

Нужен Node.js 22 или новее; проверено на Node.js 24. После `npm ci` откройте два терминала в папке проекта.

```sh
# Терминал 1: реальный локальный PostgreSQL и отдельные базы для тестов/восстановления
npm run db:local
```

```sh
# Терминал 2
npm run db:migrate
npm run db:seed
npm run dev
```

Сайт: `http://127.0.0.1:4317`, API: `http://127.0.0.1:4318`. Скрипт базы создаёт случайные локальные пароли в игнорируемой `.env`; вручную заполнять её для этого сценария не нужно. Структура и снимок каталога находятся в репозитории; обновление TVmaze не требуется для запуска.

```sh
npm run lint
npm run test:coverage
npm run build
npm run db:backup
```

Для резервного копирования нужны `pg_dump` и `pg_restore` версии не ниже версии сервера. На macOS по умолчанию используется `/opt/homebrew/opt/libpq/bin`; на Linux задайте `PG_BIN=/usr/bin`. Тесты сбрасывают только локальную `season_test`, проверка восстановления — только `season_restore`. Облачная база этими командами не очищается.

## Документация и примеры

[Архитектура](docs/ARCHITECTURE.md), [модели БД](docs/DATABASE.md), [Use Case](docs/USE_CASES.md), [API](docs/API.md), [отладка](docs/DEBUGGING.md), [инспектирование](docs/CODE_REVIEW.md), [тестирование](docs/TESTING.md), [безопасность](docs/SECURITY.md), [деплой](docs/DEPLOYMENT.md). Реальные журналы, снимки экранов и [запись asciinema](evidence/demo.cast) перечислены в [evidence](evidence/README.md). [Открыть запись в браузере](https://season-series-arsael-ovvl.onreza.app/demo/).

## Качество

**Qlty Cloud: Maintainability A**. После рефакторинга Qlty CLI и независимая [проверка CI](https://github.com/arsael/season-series/actions/runs/48088177684) не обнаруживают замечаний сложности и дублирования: **0 code smells**. [Результат анализа](https://qlty.sh/gh/arsael/projects/season-series). Это внешний рейтинг сопровождаемости; результаты ESLint, интеграционных тестов и измеренного покрытия проверяются отдельно в CI.

Код распространяется под MIT. Источник метаданных и постеров — [TVmaze](https://www.tvmaze.com/api); данные TVmaze — CC BY-SA 4.0, изображения сохраняют права владельцев. Источники и условия перечислены в [THIRD_PARTY.md](THIRD_PARTY.md).
