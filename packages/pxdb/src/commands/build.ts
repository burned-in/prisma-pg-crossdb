import { buildPrismaSchema } from '../prisma/build.js';
import type { CommandContext } from './common.js';
import { loadConfigFromArgs, readOption } from './common.js';

export async function buildCommand(ctx: CommandContext): Promise<string> {
  const config = await loadConfigFromArgs(ctx);
  const prismaDir = readOption(ctx.args, 'prisma-dir');
  const result = buildPrismaSchema(config, {
    cwd: ctx.cwd,
    prismaDir,
  });
  console.log(`Wrote companion schema: ${result.companionPath}`);
  console.log(`Wrote built schema: ${result.builtSchemaPath}`);
  return result.builtSchemaPath;
}
