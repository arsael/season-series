# Размещение и воспроизведение

## Рабочие компоненты

| Компонент        | Состояние / назначение                                                                                                                                                             |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub           | https://github.com/arsael/season-series — открытый исходный код                                                                                                                    |
| API Cloudflare   | https://season-series.arsael.workers.dev/api/health — реальная PostgreSQL, роль season_runtime                                                                                     |
| Supabase         | Проект season-series, eu-central-1, Free; 18 сериалов / 62 сезона / 516 эпизодов                                                                                                   |
| Hyperdrive       | Пул к PostgreSQL, кэш результатов отключён, до 5 соединений к origin                                                                                                               |
| Публичный сайт   | https://retired.invalid — проверен во встроенном браузере без аккаунтов провайдеров; 18 проверок API, вход, запись/чтение, редактор, мобильный экран |

Облачный API реально прошёл вход зрителя/редактора, запись и повторное чтение коллекции/реакции, отказ чужим правам, rollback неверного прогресса и отзыв сессии. Результаты находятся в `evidence/deployed-api.json`, запись — `evidence/demo.cast`.

## Сборка

`npm run build` создаёт frontend в `dist/client`, облачный Express-адаптер в `dist/server/worker.mjs` и публичный Sites-адаптер в `hosting/season-gateway/dist/server/index.js`. В Cloudflare используется compatibility_date 2026-12-07 и nodejs_compat. Сборщик включает export condition workerd для pg-cloudflare; без него первый деплой дал TypeError, что сохранено как реальный случай отладки.

Подключение БД — только серверная binding HYPERDRIVE. Административный пароль PostgreSQL не используется приложением; Hyperdrive подключается выделенной ролью season_runtime. SQL-кэш выключен, чтобы после изменения коллекции сразу читалось актуальное значение. Пароли инфраструктуры не включаются в GitHub, frontend или демо.

Sites-адаптер выдаёт статические ресурсы и передаёт `/api` в уже опубликованный Express. Он сначала проверяет Origin посетителя, затем выполняет серверный запрос к Cloudflare. Cookie остаётся same-origin для посетителя; сторонние cookies и токены в localStorage не вводятся. Для этого уровня выполнены отдельные тесты Origin, cookie, ошибок upstream, ETag/HEAD и бинарной выдачи постера.

## Бесплатные ресурсы и эксплуатационные границы

Supabase при создании подтвердил стоимость проекта 0 в месяц. Платные тарифы, Cloudflare Containers и платные дополнения не включались. Бесплатные квоты провайдеров действуют; постоянная доступность стенда и отсутствие паузы бесплатной базы навсегда не обещаются. Перед демонстрацией нужно открыть сайт без авторизации в GitHub/Cloudflare, выполнить демонстрационный вход и проверить сохранение.

Прямой адрес Cloudflare в текущей сети не прошёл полную браузерную проверку: маленькие ответы доступны, крупные ресурсы обрываются. [Cloudflare описывает](https://developers.cloudflare.com/support/troubleshooting/general-troubleshooting/service-disruption/) ограничение около 16 KB у части российских провайдеров. Итоговый адрес Sites успешно открыт и проверен независимо от прямой загрузки ресурсов Cloudflare; Дополнительная клиентская настройка для выполненной проверки не потребовалась. Результаты — `evidence/browser-checks.json`, публичные скриншоты `08–11-public` и GitHub Actions.

> The obsolete deployment address in this historical revision has been redacted. See the latest revision for the working site.
