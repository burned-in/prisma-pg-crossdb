import { applyCommand } from './apply.js';
import type { CommandContext } from './common.js';

export async function refreshCommand(ctx: CommandContext): Promise<void> {
  await applyCommand(ctx);
}
