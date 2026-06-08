import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { CrossDbConfig } from '../config.js';
import { PxdbError } from '../errors.js';
import { buildPrismaSchema } from './build.js';

function fixtureDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'pxdb-build-'));
  mkdirSync(join(dir, 'prisma', 'models'), { recursive: true });
  writeFileSync(
    join(dir, 'prisma', 'schema.prisma'),
    `generator client {\n  provider = "prisma-client-js"\n}\n\ndatasource db {\n  provider = "postgresql"\n  url = env("DATABASE_URL")\n  schemas = ["public"]\n}\n`,
  );
  writeFileSync(
    join(dir, 'prisma', 'models', 'user.prisma'),
    `model User {\n  id String @id\n  email String\n\n  // @crossdb.relations\n\n  @@schema("public")\n}\n`,
  );
  return dir;
}

const config: CrossDbConfig = [
  {
    name: 'billing',
    url: 'postgres://billing_readonly:secret@billing-db.internal:5432/billing',
    remoteSchema: 'public',
    version: 'v202606081230',
    tables: [
      {
        table: 'Invoice',
        model: 'BillingInvoice',
        columns: [
          { name: 'id', type: 'String', id: true },
          { name: 'userId', type: 'String' },
          { name: 'amount', type: 'Decimal' },
        ],
      },
    ],
    relations: [
      {
        name: 'UserBillingInvoices',
        from: 'public.User',
        to: 'billing.Invoice',
        kind: 'hasMany',
        as: 'invoices',
        backAs: 'user',
        fields: { id: 'userId' },
      },
    ],
  },
];

describe('Prisma schema build', () => {
  test('writes companion and built schemas without mutating user files', () => {
    const dir = fixtureDir();
    const userPath = join(dir, 'prisma', 'models', 'user.prisma');
    const before = readFileSync(userPath, 'utf8');
    const result = buildPrismaSchema(config, { cwd: dir });

    expect(readFileSync(userPath, 'utf8')).toBe(before);
    expect(result.companionSchema).toContain('model BillingInvoice');
    expect(result.companionSchema).toContain(
      '@@schema("xdb_billing_v202606081230")',
    );
    expect(result.builtSchema).toContain(
      'invoices BillingInvoice[] @relation("UserBillingInvoices")',
    );
    expect(result.builtSchema).toContain(
      'user User @relation("UserBillingInvoices", fields: [userId], references: [id])',
    );
    expect(result.builtSchema).toContain(
      'schemas = ["public", "xdb_billing_v202606081230"]',
    );
  });

  test('fails when required anchor is missing', () => {
    const dir = fixtureDir();
    writeFileSync(
      join(dir, 'prisma', 'models', 'user.prisma'),
      `model User {\n  id String @id\n  email String\n\n  @@schema("public")\n}\n`,
    );
    expect(() => buildPrismaSchema(config, { cwd: dir })).toThrow(PxdbError);
  });

  test('fails when generated model conflicts with user model', () => {
    const dir = fixtureDir();
    writeFileSync(
      join(dir, 'prisma', 'models', 'billing.prisma'),
      `model BillingInvoice {\n  id String @id\n  @@schema("public")\n}\n`,
    );
    expect(() => buildPrismaSchema(config, { cwd: dir })).toThrow(PxdbError);
  });

  test('fails when relation field types differ', () => {
    const dir = fixtureDir();
    const mismatchedConfig: CrossDbConfig = [
      {
        ...config[0],
        tables: [
          {
            table: 'Invoice',
            model: 'BillingInvoice',
            columns: [
              { name: 'id', type: 'String', id: true },
              { name: 'userId', type: 'Int' },
            ],
          },
        ],
      },
    ];
    expect(() => buildPrismaSchema(mismatchedConfig, { cwd: dir })).toThrow(
      PxdbError,
    );
  });
});
