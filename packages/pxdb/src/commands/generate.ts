import {
  prismaGenerateCommand,
  resolvePackageManager,
} from '../package-manager.js';
import { buildCommand } from './build.js';
import type { CommandContext } from './common.js';
import { readOption, spawnCommand } from './common.js';

export async function generateCommand(ctx: CommandContext): Promise<void> {
  const builtSchemaPath = await buildCommand(ctx);
  const packageManager = resolvePackageManager({
    cwd: ctx.cwd,
    override: readOption(ctx.args, 'package-manager'),
  });
  const command = prismaGenerateCommand(packageManager, builtSchemaPath);
  console.log(
    `Running Prisma generate with ${packageManager}: ${command.command} ${command.args.join(' ')}`,
  );
  await spawnCommand(command.command, command.args, { cwd: ctx.cwd });
}
