import type { ColumnConfig, CrossDbConfig } from '../config.js';
import { activeSchemaName, defaultModelName } from '../config.js';
import { PxdbError } from '../errors.js';
import type { CompanionResult, RelationPatch } from './generate-companion.js';
import type { ParsedSchema } from './parse.js';

export interface CollisionCheckResult {
  errors: PxdbError[];
}

export function checkCollisions(
  parsed: ParsedSchema,
  companion: CompanionResult,
  config: CrossDbConfig,
): CollisionCheckResult {
  const errors: PxdbError[] = [];
  const generatedModelNames = new Set<string>();
  const generatedFields = generatedFieldMaps(config);

  for (const model of companion.models) {
    if (generatedModelNames.has(model.name)) {
      errors.push(
        new PxdbError(
          'PXDB_GENERATED_MODEL_COLLISION',
          `Generated model name ${model.name} is produced more than once.`,
        ),
      );
    }
    generatedModelNames.add(model.name);
    if (parsed.models.has(model.name)) {
      errors.push(
        new PxdbError(
          'PXDB_MODEL_COLLISION',
          `Generated model ${model.name} conflicts with a user-defined model.`,
        ),
      );
    }
    if (parsed.enums.has(model.name) || parsed.types.has(model.name)) {
      errors.push(
        new PxdbError(
          'PXDB_TYPE_COLLISION',
          `Generated model ${model.name} conflicts with a user-defined enum/type.`,
        ),
      );
    }
  }

  for (const remote of config) {
    const schemaName = activeSchemaName(remote);
    for (const model of parsed.models.values()) {
      if (model.schema === schemaName) {
        errors.push(
          new PxdbError(
            'PXDB_SCHEMA_COLLISION',
            `Generated schema ${schemaName} is already used by user model ${model.name}.`,
          ),
        );
      }
    }
  }

  for (const patch of companion.relationPatches) {
    checkRelationPatch(parsed, patch, errors);
  }
  checkGeneratedRelationFields(parsed, generatedFields, config, errors);

  return { errors };
}

export function throwIfCollisions(result: CollisionCheckResult): void {
  if (result.errors.length === 0) {
    return;
  }
  const detail = result.errors
    .map((error) => `- [${error.code}] ${error.message}`)
    .join('\n');
  throw new PxdbError(
    'PXDB_COLLISION',
    `CrossDB collision check failed:\n${detail}`,
  );
}

function checkRelationPatch(
  parsed: ParsedSchema,
  patch: RelationPatch,
  errors: PxdbError[],
) {
  const model = parsed.models.get(patch.model);
  if (!model) {
    errors.push(
      new PxdbError(
        'PXDB_RELATION_TARGET_MISSING',
        `Relation ${patch.relationName} targets missing user model ${patch.model}.`,
      ),
    );
    return;
  }
  if (!model.hasCrossDbAnchor) {
    errors.push(
      new PxdbError(
        'PXDB_ANCHOR_MISSING',
        `Model ${patch.model} needs // @crossdb.relations for generated field ${patch.fieldName}.`,
      ),
    );
  }
  const existing = model.fields.get(patch.fieldName);
  if (existing) {
    errors.push(
      new PxdbError(
        'PXDB_RELATION_FIELD_COLLISION',
        `Generated relation field ${patch.model}.${patch.fieldName} conflicts with existing field line: ${existing.line.trim()}`,
      ),
    );
  }
  const relationRegex = new RegExp(
    `@relation\\("${escapeRegExp(patch.relationName)}"`,
  );
  if (relationRegex.test(model.body)) {
    errors.push(
      new PxdbError(
        'PXDB_RELATION_NAME_COLLISION',
        `Relation name ${patch.relationName} already appears in user model ${patch.model}.`,
      ),
    );
  }
}

function checkGeneratedRelationFields(
  parsed: ParsedSchema,
  generatedFields: Map<string, Map<string, ColumnConfig>>,
  config: CrossDbConfig,
  errors: PxdbError[],
) {
  for (const remote of config) {
    for (const relation of remote.relations ?? []) {
      const fromModelName = relation.from.split('.').at(-1);
      const toModelName = relation.to.split('.').at(-1);
      const generatedModelName = generatedModelNameForRef(config, relation.to);
      if (!fromModelName || !toModelName || !generatedModelName) {
        continue;
      }
      const fromModel = parsed.models.get(fromModelName);
      const toFields = generatedFields.get(generatedModelName);
      if (!fromModel || !toFields) {
        continue;
      }
      if (toFields.has(relation.backAs)) {
        errors.push(
          new PxdbError(
            'PXDB_GENERATED_RELATION_FIELD_COLLISION',
            `Generated relation field ${generatedModelName}.${relation.backAs} conflicts with a remote table column.`,
          ),
        );
      }
      for (const [fromFieldName, toFieldName] of Object.entries(
        relation.fields,
      )) {
        const fromField = fromModel.fields.get(fromFieldName);
        const toField = toFields.get(toFieldName);
        if (!fromField || !toField) {
          errors.push(
            new PxdbError(
              'PXDB_RELATION_FIELD_MISSING',
              `Relation ${relation.name} maps ${fromModelName}.${fromFieldName} to ${generatedModelName}.${toFieldName}, but one side is missing.`,
            ),
          );
          continue;
        }
        if (
          normalizePrismaType(fromField.type) !==
          normalizePrismaType(toField.type)
        ) {
          errors.push(
            new PxdbError(
              'PXDB_RELATION_TYPE_MISMATCH',
              `Relation ${relation.name} maps ${fromModelName}.${fromFieldName} (${fromField.type}) to ${generatedModelName}.${toFieldName} (${toField.type}).`,
            ),
          );
        }
      }
    }
  }
}

function generatedFieldMaps(
  config: CrossDbConfig,
): Map<string, Map<string, ColumnConfig>> {
  const result = new Map<string, Map<string, ColumnConfig>>();
  for (const remote of config) {
    for (const table of remote.tables) {
      const modelName = defaultModelName(remote, table);
      result.set(
        modelName,
        new Map((table.columns ?? []).map((column) => [column.name, column])),
      );
    }
  }
  return result;
}

function generatedModelNameForRef(
  config: CrossDbConfig,
  ref: string,
): string | undefined {
  const [remoteName, tableName] = ref.split('.');
  const remote = config.find((item) => item.name === remoteName);
  const table = remote?.tables.find((item) => item.table === tableName);
  return remote && table ? defaultModelName(remote, table) : undefined;
}

function normalizePrismaType(type: string): string {
  return type.replace(/[?[\]]/g, '');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
