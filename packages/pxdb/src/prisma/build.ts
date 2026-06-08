import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CrossDbConfig } from '../config.js';
import { activeSchemaName } from '../config.js';
import { fail } from '../errors.js';
import { applyRelationPatches } from './anchors.js';
import { checkCollisions, throwIfCollisions } from './collisions.js';
import { generateCompanion } from './generate-companion.js';
import { mergeParsedSchemas, readPrismaSchemaFolder } from './parse.js';

export interface BuildOptions {
  cwd?: string;
  prismaDir?: string;
  dryRun?: boolean;
}

export interface BuildResult {
  builtSchemaPath: string;
  companionPath: string;
  builtSchema: string;
  companionSchema: string;
  generatedSchemas: string[];
}

export function buildPrismaSchema(
  config: CrossDbConfig,
  options: BuildOptions = {},
): BuildResult {
  const cwd = options.cwd ?? process.cwd();
  const prismaDir = options.prismaDir ?? join(cwd, 'prisma');
  const crossDbDir = join(prismaDir, '.crossdb');
  const companionPath = join(crossDbDir, 'crossdb.generated.prisma');
  const builtSchemaPath = join(crossDbDir, 'schema.built.prisma');
  const userFiles = readPrismaSchemaFolder(prismaDir);
  if (userFiles.length === 0) {
    fail('PXDB_NO_PRISMA_SCHEMA', `No .prisma files found under ${prismaDir}`);
  }

  const parsed = mergeParsedSchemas(userFiles);
  if (parsed.datasourceProvider && parsed.datasourceProvider !== 'postgresql') {
    fail(
      'PXDB_POSTGRES_ONLY',
      `Datasource provider must be postgresql. Received: ${parsed.datasourceProvider}`,
    );
  }

  const companion = generateCompanion(config);
  throwIfCollisions(checkCollisions(parsed, companion, config));

  const generatedSchemas = [...new Set(config.map(activeSchemaName))];
  const builtUserContent = userFiles
    .map((file) => {
      const patched = applyRelationPatches(
        file.content,
        companion.relationPatches,
      );
      const withSchemas = patchDatasourceSchemas(patched, generatedSchemas);
      return `// ---- ${file.relativePath} ----\n${withSchemas.trimEnd()}\n`;
    })
    .join('\n');
  const builtSchema = `${builtUserContent}\n// ---- .crossdb/crossdb.generated.prisma ----\n${companion.content}`;

  if (!options.dryRun) {
    mkdirSync(crossDbDir, { recursive: true });
    writeFileSync(companionPath, companion.content);
    writeFileSync(builtSchemaPath, builtSchema);
  }

  return {
    builtSchema,
    builtSchemaPath,
    companionPath,
    companionSchema: companion.content,
    generatedSchemas,
  };
}

export function patchDatasourceSchemas(
  content: string,
  generatedSchemas: string[],
): string {
  const datasourceMatch = /datasource\s+\w+\s*\{[\s\S]*?\}/m.exec(content);
  if (!datasourceMatch) {
    return content;
  }
  const block = datasourceMatch[0];
  const currentSchemas = new Set<string>();
  const schemasMatch = /schemas\s*=\s*\[([^\]]*)\]/m.exec(block);
  if (schemasMatch) {
    for (const match of schemasMatch[1].matchAll(/"([^"]+)"/g)) {
      currentSchemas.add(match[1]);
    }
  } else {
    const schemaMatch = /schema\s*=\s*"([^"]+)"/m.exec(block);
    if (schemaMatch) {
      currentSchemas.add(schemaMatch[1]);
    }
  }
  for (const schema of generatedSchemas) {
    currentSchemas.add(schema);
  }
  if (currentSchemas.size === 0) {
    return content;
  }
  const schemasLine = `  schemas = [${[...currentSchemas].map((schema) => `"${schema}"`).join(', ')}]`;
  const patchedBlock = schemasMatch
    ? block.replace(/\s*schemas\s*=\s*\[[^\]]*\]/m, `\n${schemasLine}`)
    : block.replace(/\n\}/, `\n${schemasLine}\n}`);
  return `${content.slice(0, datasourceMatch.index)}${patchedBlock}${content.slice(datasourceMatch.index + block.length)}`;
}
