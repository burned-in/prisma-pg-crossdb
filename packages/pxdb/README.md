# @bunin/prisma-pg-crossdb

`@bunin/prisma-pg-crossdb` provides the `pxdb` CLI for PostgreSQL-only Prisma CrossDB prototypes.

- PostgreSQL + `postgres_fdw` only.
- No `dblink` support.
- User-owned Prisma schema files are never modified.
- Prisma generates final Client types from `prisma/.crossdb/schema.built.prisma`.

Docs: https://pxdb.bunin.app/
