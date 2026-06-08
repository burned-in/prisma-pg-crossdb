import { controlSchemaDdl } from '../db/control-schema.js';
import type { CommandContext } from './common.js';
import { executeSqlWithPsql, hasFlag, writeCrossDbFile } from './common.js';

export async function initCommand(ctx: CommandContext): Promise<void> {
  const sql = controlSchemaDdl();
  if (hasFlag(ctx.args, 'execute')) {
    await executeSqlWithPsql(sql, ctx);
    console.log('Initialized _prisma_crossdb control schema.');
    return;
  }
  const path = writeCrossDbFile(ctx.cwd, 'control-schema.sql', sql);
  console.log(`Wrote control schema DDL: ${path}`);
}
