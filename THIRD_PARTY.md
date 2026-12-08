# Источники и условия использования

- Учебная основа предметной области: Michael Herman, [Test-Driven Development with Node, Postgres and Knex](https://mherman.org/blog/test-driven-development-with-node/), из [Project Based Learning](https://github.com/practical-tutorials/project-based-learning#nodejs). SEASON — самостоятельная расширенная реализация; нет заявления о внесении изменений в upstream.
- Каталог: [TVmaze API](https://www.tvmaze.com/api), снимок `data/catalog.json`, время извлечения в файле. Метаданные TVmaze распространяются по [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); этот набор и производные данные сохраняют указанную лицензию. Русские краткие описания подготовлены для проекта; оригинальные рейтинги и эпизоды происходят из TVmaze. Возрастные отметки — редакционные демонстрационные поля, не официальный рейтинг регулятора.
- Постеры: TVmaze CDN, права на изображения сохраняются за владельцами. [Документация API](https://www.tvmaze.com/api) разрешает hotlink и рекомендует кэширование. `public/posters/manifest.json` фиксирует исходные URL, страницы сериалов и контрольные суммы. Ссылка на TVmaze присутствует в интерфейсе и каждой карточке.
- Шрифт Manrope: [The Manrope Project Authors](https://github.com/googlefonts/manrope), SIL Open Font License 1.1; пакет `@fontsource-variable/manrope`, текст лицензии включён в `public/licenses/manrope-OFL.txt`.
- Lucide: ISC, [lucide.dev/license](https://lucide.dev/license); библиотеки React, Express, Knex, pg, Vite и прочие сохраняют собственные лицензии npm-пакетов. Точные версии находятся в `package-lock.json`.

Лицензия MIT корня относится к собственному коду проекта и не переопределяет условия TVmaze, шрифта, изображений или зависимостей.
