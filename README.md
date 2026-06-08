# Prisma PG CrossDB

`@bunin/prisma-pg-crossdb` provides the `pxdb` CLI: a PostgreSQL-only Prisma CrossDB utility. `pxdb` mounts remote PostgreSQL tables through `postgres_fdw`, generates companion Prisma schema files, builds `prisma/.crossdb/schema.built.prisma`, and lets Prisma generate the final Client types.

- Docs: https://pxdb.bunin.app/
- Package: `@bunin/prisma-pg-crossdb`
- CLI: `pxdb`
- Repository: https://github.com/burned-in/prisma-pg-crossdb

## Workspace

```txt
apps/docs-site      multilingual static docs site for pxdb.bunin.app
packages/pxdb       published @bunin/prisma-pg-crossdb package
examples/basic      minimal Prisma/PostgreSQL CrossDB example
scripts/release     version, pack, and publish helpers
```

## Common commands

```bash
bun run test
bun run typecheck
bun run build
bun run docs:build
bun run pack:all
```

See `docs/prisma-pg-crossdb-design.md` and `examples/basic`.
