#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import { applyCommand } from './commands/apply.js';
import { buildCommand } from './commands/build.js';
import type { CommandContext } from './commands/common.js';
import { generateCommand } from './commands/generate.js';
import { initCommand } from './commands/init.js';
import { planCommand } from './commands/plan.js';
import { refreshCommand } from './commands/refresh.js';
import { statusCommand } from './commands/status.js';
import { validateCommand } from './commands/validate.js';
import { PxdbError } from './errors.js';

const commands = new Map<string, (ctx: CommandContext) => Promise<unknown>>([
  ['init', initCommand],
  ['plan', planCommand],
  ['apply', applyCommand],
  ['refresh', refreshCommand],
  ['build', buildCommand],
  ['generate', generateCommand],
  ['validate', validateCommand],
  ['status', statusCommand],
]);

export async function runCli(
  argv = process.argv.slice(2),
  cwd = process.cwd(),
): Promise<void> {
  const [commandName, ...args] = argv;
  if (!commandName || commandName === '--help' || commandName === '-h') {
    printHelp();
    return;
  }
  if (commandName === '--version' || commandName === '-v') {
    console.log('1.0.0');
    return;
  }
  const command = commands.get(commandName);
  if (!command) {
    printHelp();
    throw new PxdbError(
      'PXDB_UNKNOWN_COMMAND',
      `Unknown pxdb command: ${commandName}`,
    );
  }
  await command({ args, cwd });
}

function printHelp(): void {
  console.log(`Prisma PG CrossDB (pxdb)

Usage:
  pxdb <command> [options]

Commands:
  init       Write or execute _prisma_crossdb control schema DDL
  plan       Show FDW mount plan and SQL with secrets redacted
  apply      Write or execute postgres_fdw mount SQL
  refresh    Create refresh FDW SQL for a new versioned mounted schema
  build      Write prisma/.crossdb/crossdb.generated.prisma and schema.built.prisma
  generate   Run build, then Prisma generate against the built schema
  validate   Check config, anchors, collisions, provider, Prisma version, and Biome config
  status     Show configured remotes, active schemas, and mappings

Options:
  --config <path>             CrossDB config path
  --prisma-dir <path>         Prisma schema folder (default: prisma)
  --package-manager <pm>      npm | yarn | pnpm | bun (generate only)
  --execute                   Execute SQL with psql instead of writing SQL files
  --database-url <url>        Primary database URL for --execute
`);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  runCli().catch((error: unknown) => {
    if (error instanceof PxdbError) {
      console.error(`[${error.code}] ${error.message}`);
    } else if (error instanceof Error) {
      console.error(error.message);
    } else {
      console.error(String(error));
    }
    process.exitCode = 1;
  });
}
