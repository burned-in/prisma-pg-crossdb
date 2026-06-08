import { fail } from '../errors.js';
import type { RelationPatch } from './generate-companion.js';
import { findBlocks } from './parse.js';

export const CROSSDB_RELATIONS_ANCHOR = '// @crossdb.relations';

export function applyRelationPatches(
  content: string,
  patches: RelationPatch[],
): string {
  if (patches.length === 0) {
    return content;
  }
  const patchesByModel = groupByModel(patches);
  let output = content;
  const blocks = findBlocks(content, 'model').reverse();

  for (const block of blocks) {
    const modelPatches = patchesByModel.get(block.name);
    if (!modelPatches || modelPatches.length === 0) {
      continue;
    }
    if (!block.body.includes(CROSSDB_RELATIONS_ANCHOR)) {
      fail(
        'PXDB_ANCHOR_MISSING',
        `Model ${block.name} needs ${CROSSDB_RELATIONS_ANCHOR} for CrossDB relation patches.`,
      );
    }
    const replacement = modelPatches.map((patch) => patch.line).join('\n');
    const patchedBlock = block.content.replace(
      /^[ \t]*\/\/ @crossdb\.relations[ \t]*$/m,
      replacement,
    );
    output = `${output.slice(0, block.start)}${patchedBlock}${output.slice(block.end)}`;
  }

  return output;
}

function groupByModel(patches: RelationPatch[]): Map<string, RelationPatch[]> {
  const result = new Map<string, RelationPatch[]>();
  for (const patch of patches) {
    const existing = result.get(patch.model) ?? [];
    existing.push(patch);
    result.set(patch.model, existing);
  }
  return result;
}
