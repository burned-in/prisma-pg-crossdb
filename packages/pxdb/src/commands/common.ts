import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadCrossDbConfig } from '../config.js';
import { fail } from '../errors.js';

export interface CommandContext {
  cwd: string;
  args: string[];
}

export function readOption(args: string[], name: string): string | undefined {
  const flag = `--${name}`;
  const index = args.indexOf(flag);
  if (index >= 0) {
    return args[index + 1];
  }
  const prefix = `${flag}=`;
  const match = args.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length) : undefined;
}

export function hasFlag(args: string[], name: string): boolean {
  return args.includes(`--${name}`);
}

export async function loadConfigFromArgs(ctx: CommandContext) {
  return loadCrossDbConfig({
    configPath: readOption(ctx.args, 'config'),
    cwd: ctx.cwd,
  });
}

export function writeCrossDbFile(
  cwd: string,
  filename: string,
  content: string,
): string {
  const dir = join(cwd, 'prisma', '.crossdb');
  mkdirSync(dir, { recursive: true });
  const path = join(dir, filename);
  writeFileSync(path, content);
  return path;
}

export async function executeSqlWithPsql(
  sql: string,
  ctx: CommandContext,
): Promise<void> {
  const databaseUrl =
    readOption(ctx.args, 'database-url') ?? process.env.DATABASE_URL;
  if (!databaseUrl) {
    fail(
      'PXDB_DATABASE_URL_REQUIRED',
      '--execute requires --database-url or DATABASE_URL.',
    );
  }
  await spawnCommand(
    'psql',
    [databaseUrl, '-v', 'ON_ERROR_STOP=1', '-f', '-'],
    {
      cwd: ctx.cwd,
      stdin: sql,
    },
  );
}

export function ensureBiomeConfig(cwd: string): void {
  const candidates = ['biome.json', 'biome.jsonc'];
  if (!candidates.some((candidate) => existsSync(join(cwd, candidate)))) {
    fail(
      'PXDB_BIOME_CONFIG_MISSING',
      'Biome scripts are configured, but no biome.json or biome.jsonc was found. Add Biome config before running lint/format.',
    );
  }
}

export async function spawnCommand(
  command: string,
  args: string[],
  options: { cwd: string; stdin?: string } = { cwd: process.cwd() },
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      stdio: options.stdin ? ['pipe', 'inherit', 'inherit'] : 'inherit',
    });
    if (options.stdin && child.stdin) {
      child.stdin.write(options.stdin);
      child.stdin.end();
    }
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(
          new Error(`${command} ${args.join(' ')} exited with code ${code}`),
        );
      }
    });
  });
}
