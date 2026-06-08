import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export interface PrismaSchemaFile {
  path: string;
  relativePath: string;
  content: string;
}

export interface ParsedField {
  name: string;
  type: string;
  line: string;
}

export interface ParsedModel {
  name: string;
  body: string;
  content: string;
  fields: Map<string, ParsedField>;
  schema?: string;
  hasCrossDbAnchor: boolean;
}

export interface ParsedSchema {
  models: Map<string, ParsedModel>;
  enums: Set<string>;
  types: Set<string>;
  datasourceProvider?: string;
  datasourceSchemas: Set<string>;
}

export function readPrismaSchemaFolder(prismaDir: string): PrismaSchemaFile[] {
  const files: PrismaSchemaFile[] = [];
  walk(prismaDir, prismaDir, files);
  return files.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
}

function walk(root: string, dir: string, files: PrismaSchemaFile[]) {
  for (const entry of readdirSync(dir)) {
    if (entry === '.crossdb') {
      continue;
    }
    const path = join(dir, entry);
    const stats = statSync(path);
    if (stats.isDirectory()) {
      walk(root, path, files);
      continue;
    }
    if (stats.isFile() && entry.endsWith('.prisma')) {
      files.push({
        content: readFileSync(path, 'utf8'),
        path,
        relativePath: relative(root, path),
      });
    }
  }
}

export function parsePrismaSchema(content: string): ParsedSchema {
  const models = new Map<string, ParsedModel>();
  const enums = new Set<string>();
  const types = new Set<string>();
  const datasourceSchemas = new Set<string>();
  let datasourceProvider: string | undefined;

  for (const block of findBlocks(content, 'model')) {
    const fields = new Map<string, ParsedField>();
    for (const line of block.body.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('@@')) {
        continue;
      }
      const match = /^(\w+)\s+([^\s]+)/.exec(trimmed);
      if (match) {
        fields.set(match[1], { line, name: match[1], type: match[2] });
      }
    }
    const schemaMatch = /@@schema\("([^"]+)"\)/.exec(block.body);
    models.set(block.name, {
      body: block.body,
      content: block.content,
      fields,
      hasCrossDbAnchor: block.body.includes('// @crossdb.relations'),
      name: block.name,
      schema: schemaMatch?.[1],
    });
  }

  for (const block of findBlocks(content, 'enum')) {
    enums.add(block.name);
  }
  for (const block of findBlocks(content, 'type')) {
    types.add(block.name);
  }
  for (const block of findBlocks(content, 'datasource')) {
    const providerMatch = /provider\s*=\s*"([^"]+)"/.exec(block.body);
    if (providerMatch) {
      datasourceProvider = providerMatch[1];
    }
    for (const schema of extractSchemas(block.body)) {
      datasourceSchemas.add(schema);
    }
  }

  return { datasourceProvider, datasourceSchemas, enums, models, types };
}

export function mergeParsedSchemas(files: PrismaSchemaFile[]): ParsedSchema {
  const merged: ParsedSchema = {
    datasourceSchemas: new Set<string>(),
    enums: new Set<string>(),
    models: new Map<string, ParsedModel>(),
    types: new Set<string>(),
  };

  for (const file of files) {
    const parsed = parsePrismaSchema(file.content);
    for (const [name, model] of parsed.models) {
      merged.models.set(name, model);
    }
    for (const name of parsed.enums) {
      merged.enums.add(name);
    }
    for (const name of parsed.types) {
      merged.types.add(name);
    }
    for (const schema of parsed.datasourceSchemas) {
      merged.datasourceSchemas.add(schema);
    }
    if (parsed.datasourceProvider) {
      merged.datasourceProvider = parsed.datasourceProvider;
    }
  }

  return merged;
}

export function findBlocks(
  content: string,
  keyword: 'model' | 'enum' | 'type' | 'datasource',
): Array<{
  name: string;
  body: string;
  content: string;
  start: number;
  end: number;
}> {
  const blocks = [];
  const regex = new RegExp(`\\b${keyword}\\s+(\\w+)\\s*\\{`, 'g');
  let match = regex.exec(content);
  while (match) {
    let index = regex.lastIndex;
    let depth = 1;
    while (index < content.length && depth > 0) {
      const char = content[index];
      if (char === '{') {
        depth += 1;
      } else if (char === '}') {
        depth -= 1;
      }
      index += 1;
    }
    const start = match.index;
    const end = index;
    const blockContent = content.slice(start, end);
    const bodyStart = content.indexOf('{', start) + 1;
    const body = content.slice(bodyStart, end - 1);
    blocks.push({ body, content: blockContent, end, name: match[1], start });
    regex.lastIndex = end;
    match = regex.exec(content);
  }
  return blocks;
}

function extractSchemas(datasourceBody: string): string[] {
  const schemasMatch = /schemas\s*=\s*\[([^\]]*)\]/m.exec(datasourceBody);
  if (schemasMatch) {
    return Array.from(schemasMatch[1].matchAll(/"([^"]+)"/g)).map(
      (match) => match[1],
    );
  }
  const schemaMatch = /schema\s*=\s*"([^"]+)"/m.exec(datasourceBody);
  return schemaMatch ? [schemaMatch[1]] : [];
}
