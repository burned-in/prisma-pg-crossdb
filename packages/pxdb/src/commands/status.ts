import { activeSchemaName, defaultModelName } from '../config.js';
import type { CommandContext } from './common.js';
import { loadConfigFromArgs } from './common.js';

export async function statusCommand(ctx: CommandContext): Promise<void> {
  const config = await loadConfigFromArgs(ctx);
  console.log('Prisma PG CrossDB status');
  for (const remote of config) {
    console.log(`- ${remote.name}: active schema ${activeSchemaName(remote)}`);
    for (const table of remote.tables) {
      console.log(
        `  - ${remote.remoteSchema ?? 'public'}.${table.table} -> ${defaultModelName(remote, table)}`,
      );
    }
  }
}
