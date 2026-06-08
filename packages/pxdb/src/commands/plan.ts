import { activeSchemaName } from '../config.js';
import { renderFdwSql } from '../db/fdw.js';
import type { CommandContext } from './common.js';
import { loadConfigFromArgs } from './common.js';

export async function planCommand(ctx: CommandContext): Promise<void> {
  const config = await loadConfigFromArgs(ctx);
  console.log('Prisma PG CrossDB plan');
  for (const remote of config) {
    console.log(
      `- remote ${remote.name}: schema ${remote.remoteSchema ?? 'public'} -> ${activeSchemaName(remote)}`,
    );
    for (const table of remote.tables) {
      console.log(`  - table ${table.table}`);
    }
  }
  console.log('\n-- postgres_fdw SQL (secrets redacted) --');
  console.log(renderFdwSql(config, { redactSecrets: true }).trimEnd());
}
