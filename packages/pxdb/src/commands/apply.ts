import { renderFdwSql } from '../db/fdw.js';
import type { CommandContext } from './common.js';
import {
  executeSqlWithPsql,
  hasFlag,
  loadConfigFromArgs,
  writeCrossDbFile,
} from './common.js';

export async function applyCommand(ctx: CommandContext): Promise<void> {
  const config = await loadConfigFromArgs(ctx);
  const sql = renderFdwSql(config, {
    redactSecrets: !hasFlag(ctx.args, 'execute'),
  });
  if (hasFlag(ctx.args, 'execute')) {
    await executeSqlWithPsql(sql, ctx);
    console.log('Applied postgres_fdw mount SQL.');
    return;
  }
  const path = writeCrossDbFile(ctx.cwd, 'fdw.apply.sql', sql);
  console.log(`Wrote postgres_fdw SQL: ${path}`);
}
