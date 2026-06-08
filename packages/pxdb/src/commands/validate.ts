import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildPrismaSchema } from '../prisma/build.js';
import type { CommandContext } from './common.js';
import { ensureBiomeConfig, loadConfigFromArgs, readOption } from './common.js';

export async function validateCommand(ctx: CommandContext): Promise<void> {
  ensureBiomeConfig(ctx.cwd);
  const config = await loadConfigFromArgs(ctx);
  buildPrismaSchema(config, {
    cwd: ctx.cwd,
    dryRun: true,
    prismaDir: readOption(ctx.args, 'prisma-dir'),
  });
  validatePrismaVersion(ctx.cwd);
  console.log(
    'Validation passed: config, schema build, collisions, anchors, PostgreSQL provider, and Biome config.',
  );
}

function validatePrismaVersion(cwd: string): void {
  const packageJsonPath = join(cwd, 'package.json');
  if (!existsSync(packageJsonPath)) {
    console.warn(
      'Warning: package.json not found; Prisma >= 6.7.0 could not be checked.',
    );
    return;
  }
  const pkg = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
    peerDependencies?: Record<string, string>;
  };
  const version =
    pkg.dependencies?.prisma ??
    pkg.devDependencies?.prisma ??
    pkg.peerDependencies?.prisma;
  if (!version) {
    console.warn(
      'Warning: prisma dependency not found; Prisma >= 6.7.0 could not be checked.',
    );
    return;
  }
  const match = /(\d+)\.(\d+)\.(\d+)/.exec(version);
  if (!match) {
    return;
  }
  const [major, minor] = match.slice(1).map(Number);
  if (major < 6 || (major === 6 && minor < 7)) {
    throw new Error(`Prisma version must be >= 6.7.0. Found: ${version}`);
  }
}
