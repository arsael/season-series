# Примеры SQL и планы запросов

Запросы ниже соответствуют реальным объектам проекта. Их можно выполнять администратором в SQL-клиенте либо через `pg`; контекст RLS приложения устанавливается только после проверки сессии. Параметры `$1` и `$2` передаются драйвером отдельно, а не подставляются строкой.

```sql
-- Поиск по двум названиям
SELECT id,slug,title,original_title FROM season.shows
WHERE title ILIKE $1 OR original_title ILIKE $1;

-- M:N: сериалы заданного жанра
SELECT s.id,s.title,g.name FROM season.shows s
JOIN season.show_genres sg ON sg.show_id=s.id
JOIN season.genres g ON g.id=sg.genre_id WHERE g.name=$1;

-- Количество и порядок эпизодов
SELECT se.number AS season,e.number,e.name,e.runtime
FROM season.seasons se JOIN season.episodes e ON e.season_id=se.id
WHERE se.show_id=$1 ORDER BY se.number,e.number;

-- Серверный UPSERT коллекции в уже аутентифицированной транзакции
SELECT * FROM season.set_library_entry($1,'watching',3,'Демонстрационная заметка');

-- Реакция: уникальная пара пользователь–сериал
INSERT INTO season.reactions(user_id,show_id,value) VALUES($1,$2,1)
ON CONFLICT(user_id,show_id) DO UPDATE SET value=EXCLUDED.value,updated_at=now();

-- Удаление только собственной строки; дополнительно действует RLS
DELETE FROM season.library WHERE user_id=$1 AND show_id=$2;

-- Контроль прав и RLS
SELECT rolname,rolsuper,rolcreatedb,rolcreaterole,rolbypassrls
FROM pg_roles WHERE rolname='season_runtime';
SELECT c.relname,c.relrowsecurity,c.relforcerowsecurity
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='season' AND c.relname IN ('library','reactions');

-- Проверка TLS текущего административного соединения
SELECT ssl,version,cipher FROM pg_stat_ssl WHERE pid=pg_backend_pid();
```

Таблицы, ограничения и индексы извлекает `node scripts/inspect-database.mjs`. В `evidence/database-inspection.json` сохранены реальные EXPLAIN ANALYZE BUFFERS для фильтра по году и связи жанров. На маленьком каталоге последовательное сканирование нормально; результаты не подтверждают не измеренный выигрыш от индексов.

Проверка ошибочной записи прогресса выполняется интеграционным набором: запрос на `progress=episode_count+1` получает 422, затем повторное чтение подтверждает прежнее значение. Дополнительно тесты пробуют прямой SQL от runtime с чужим user_id и получают отказ RLS. Эти операции проводятся в отдельной локальной тестовой БД.
