import { describe, expect, test } from 'bun:test';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  detectPackageManager,
  prismaGenerateCommand,
  resolvePackageManager,
} from './package-manager.js';

function tempDir(): string {
  return mkdtempSync(join(tmpdir(), 'pxdb-pm-'));
}

describe('package manager detection', () => {
  test('uses lockfile priority with bun first', () => {
    const dir = tempDir();
    writeFileSync(join(dir, 'package-lock.json'), '');
    writeFileSync(join(dir, 'yarn.lock'), '');
    writeFileSync(join(dir, 'pnpm-lock.yaml'), '');
    writeFileSync(join(dir, 'bun.lock'), '');
    expect(detectPackageManager(dir)).toBe('bun');
  });

  test('CLI override beats env and lockfiles', () => {
    const dir = tempDir();
    writeFileSync(join(dir, 'bun.lock'), '');
    expect(
      resolvePackageManager({
        cwd: dir,
        env: { PXDB_PACKAGE_MANAGER: 'pnpm' },
        override: 'yarn',
      }),
    ).toBe('yarn');
  });

  test('maps Prisma generate commands', () => {
    expect(
      prismaGenerateCommand('npm', 'prisma/.crossdb/schema.built.prisma'),
    ).toEqual({
      args: [
        'prisma',
        'generate',
        '--schema',
        'prisma/.crossdb/schema.built.prisma',
      ],
      command: 'npx',
    });
    expect(prismaGenerateCommand('bun', 'schema.prisma').command).toBe('bunx');
  });
});
