# Verification evidence

The repository retains results that support the application's documented behavior:

- `deployed-api.json`, `demo.cast`, and `logs/deployed-api.txt`: requests against the public deployment, persistence, authorization, isolation, rollback, and logout.
- `browser-checks.json` and `screenshots/08–11-public-*`: the public catalogue, detail page, mobile layout, and editor.
- `logs/tests.txt` and `logs/lint.txt`: automated checks and their measured coverage scope.
- `backup-restore.json` and `logs/backup-restore.txt`: restore verification for all application tables in a separate database.
- `database-inspection.json` and `remote-database.json`: schema inventory, query plans, runtime-role privileges, RLS, and the checked TLS connection.
- `deployment-debug.json`, migration reproduction, and the validation-before log: reproducible defects and the corresponding corrections described in the engineering documentation.
- `screenshots/12-qlty-maintainability-A.jpg`: a snapshot of the official maintainability badge, not a dashboard screenshot. `qlty-smells.json` and `logs/qlty-ci.txt` confirm zero findings after refactoring; `logs/qlty-cloud-build.txt` retains the historical baseline.

Local filesystem paths in retained historical logs are normalized to `<project>` or `<runtime>`. Test outcomes and measurements are preserved. Database dumps, credentials, temporary build files, and preparation notes are excluded.
