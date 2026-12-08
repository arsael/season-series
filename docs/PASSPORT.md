# Технический паспорт SEASON

| Параметр               | Значение                                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Проект                 | SEASON — каталог сериалов и личная коллекция                                                                        |
| Каталог                | [Project Based Learning, Node.js](https://github.com/practical-tutorials/project-based-learning#nodejs)             |
| Выбранный учебник      | [Test-Driven Development with Node, Postgres and Knex](https://mherman.org/blog/test-driven-development-with-node/) |
| Исходники              | https://github.com/arsael/season-series                                                                             |
| Публикация             | https://season-series-arsael-ovvl.onreza.app/                                                              |
| Проверка API           | https://season-series-arsael-ovvl.onreza.app/api/health                                                    |
| Frontend               | JavaScript, React 19, Vite, CSS                                                                                     |
| Backend                | Node.js 24 / Express 5, ONREZA                                                               |
| БД                     | PostgreSQL 17.12 в Supabase, регион eu-central-1                                                                    |
| Соединение             | pg.Pool до 3 соединений, TLS, роль season_runtime                                                                   |
| Языки программирования | JavaScript и PL/pgSQL; SQL для DDL/DML, CSS/HTML для интерфейса                                                     |
| Зритель                | viewer@season.example / SeasonDemo2026!                                                                             |
| Редактор               | editor@season.example / SeasonDemo2026!                                                                             |
| Формат демо            | asciinema, evidence/demo.cast; реальные запросы и результаты, до 2 минут                                            |
| Локальный запуск       | README.md, npm ci → db:local → db:migrate → db:seed → dev                                                           |

Административные пароли и токены не являются демонстрационными доступами и не публикуются.
