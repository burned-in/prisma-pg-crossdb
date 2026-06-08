import { describe, expect, test } from 'bun:test';
import { controlSchemaDdl } from './control-schema.js';
import { REDACTED_PASSWORD_PLACEHOLDER, renderFdwSql } from './fdw.js';

describe('SQL generation', () => {
  test('renders control schema tables', () => {
    const ddl = controlSchemaDdl();
    expect(ddl).toContain('CREATE SCHEMA IF NOT EXISTS "_prisma_crossdb"');
    expect(ddl).toContain('"schema_versions"');
    expect(ddl).not.toContain('dblink');
  });

  test('renders postgres_fdw SQL with versioned schema and redacted secret', () => {
    const sql = renderFdwSql(
      [
        {
          name: 'billing',
          url: 'postgres://billing_readonly:secret@billing-db.internal:5432/billing',
          version: 'v202606081230',
          tables: [
            {
              table: 'Invoice',
              columns: [{ name: 'id', type: 'String', id: true }],
            },
          ],
        },
      ],
      { redactSecrets: true },
    );
    expect(sql).toContain('CREATE EXTENSION IF NOT EXISTS postgres_fdw');
    expect(sql).toContain('CREATE SERVER IF NOT EXISTS "pxdb_billing"');
    expect(sql).toContain(
      'CREATE SCHEMA IF NOT EXISTS "xdb_billing_v202606081230"',
    );
    expect(sql).toContain(`password '${REDACTED_PASSWORD_PLACEHOLDER}'`);
    expect(sql).not.toContain('dblink');
  });
});
