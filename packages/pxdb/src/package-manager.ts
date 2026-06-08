import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fail } from './errors.js';

export type PackageManager = 'npm' | 'yarn' | 'pnpm' | 'bun';

const packageManagers = new Set<PackageManager>(['npm', 'yarn', 'pnpm', 'bun']);

export interface PackageManagerOptions {
  cwd?: string;
  override?: string;
  env?: Record<string, string | undefined>;
}

export function resolvePackageManager(
  options: PackageManagerOptions = {},
): PackageManager {
  const cwd = options.cwd ?? process.cwd();
  const env = options.env ?? process.env;
  const value = options.override ?? env.PXDB_PACKAGE_MANAGER;
  if (value) {
    return assertPackageManager(
      value,
      options.override ? 'CLI flag' : 'PXDB_PACKAGE_MANAGER',
    );
  }
  return detectPackageManager(cwd);
}

export function detectPackageManager(
  cwd: string = process.cwd(),
): PackageManager {
  if (existsSync(join(cwd, 'bun.lockb')) || existsSync(join(cwd, 'bun.lock'))) {
    return 'bun';
  }
  if (existsSync(join(cwd, 'pnpm-lock.yaml'))) {
    return 'pnpm';
  }
  if (existsSync(join(cwd, 'yarn.lock'))) {
    return 'yarn';
  }
  if (existsSync(join(cwd, 'package-lock.json'))) {
    return 'npm';
  }
  return 'npm';
}

export function prismaGenerateCommand(
  packageManager: PackageManager,
  schemaPath: string,
): { command: string; args: string[] } {
  const args = ['prisma', 'generate', '--schema', schemaPath];
  switch (packageManager) {
    case 'npm':
      return { command: 'npx', args: args.slice(0) };
    case 'yarn':
      return { command: 'yarn', args: args.slice(0) };
    case 'pnpm':
      return { command: 'pnpm', args: args.slice(0) };
    case 'bun':
      return { command: 'bunx', args: args.slice(0) };
  }
}

export function assertPackageManager(
  value: string,
  source: string,
): PackageManager {
  if (packageManagers.has(value as PackageManager)) {
    return value as PackageManager;
  }
  fail(
    'PXDB_INVALID_PACKAGE_MANAGER',
    `${source} must be one of npm, yarn, pnpm, or bun. Received: ${value}`,
  );
}
