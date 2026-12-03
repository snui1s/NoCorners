# Migrations

All schema changes go through Alembic. The model file and the migration change in the same commit.

## Rules

- One migration per change, named for what it does (`0003_documents_and_shares.py`). Never edit a migration that has been applied elsewhere; add a new one.
- Autogenerate, then read it. Remove noise, add the indexes and constraints the model implies, and check the downgrade.
- Make migrations safe on populated tables: add a nullable column, backfill, then tighten. Large backfills run in batches.
- A migration contains schema changes and, if needed, data fixes for that change only. No application imports of models that may change later; use lightweight table definitions inside the migration.
- The container starts with `alembic upgrade head` before serving.
- Store times in UTC. Use one custom column type that forces UTC so SQLite tests and Postgres agree.
- Test one upgrade on a copy of realistic data when the change moves existing rows.

## Never

- `Base.metadata.create_all()` in production code.
- Hand-written SQL against the live database to change a schema.
- Dropping a column in the same release that stops using it; ship the code first, drop later.
