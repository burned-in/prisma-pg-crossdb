import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fail } from './errors.js';

export type ScalarType =
  | 'String'
  | 'Int'
  | 'BigInt'
  | 'Float'
  | 'Decimal'
  | 'Boolean'
  | 'DateTime'
  | 'Json'
  | 'Bytes';

export interface ColumnConfig {
  name: string;
  type: ScalarType | string;
  id?: boolean;
  unique?: boolean;
  optional?: boolean;
  list?: boolean;
  default?: string;
  map?: string;
  db?: string;
}

export interface TableConfig {
  table: string;
  model?: string;
  columns?: ColumnConfig[];
}

export type RelationKind = 'hasMany' | 'hasOne';

export interface RelationConfig {
  name: string;
  from: string;
  to: string;
  kind: RelationKind;
  as: string;
  backAs: string;
  fields: Record<string, string>;
}

export interface RemoteConfig {
  name: string;
  url: string;
  remoteSchema?: string;
  modelPrefix?: string;
  version?: string;
  activeSchema?: string;
  tables: TableConfig[];
  relations?: RelationConfig[];
}

export type CrossDbConfig = RemoteConfig[];

export function defineCrossDb(config: CrossDbConfig): CrossDbConfig {
  return config;
}

export function env(name: string): string {
  const value = process.env[name];
  if (!value) {
    fail('PXDB_MISSING_ENV', `Missing required environment variable: ${name}`);
  }
  return value;
}

export interface LoadConfigOptions {
  cwd?: string;
  configPath?: string;
}

const defaultConfigNames = [
  'crossdb.config.ts',
  'crossdb.config.mjs',
  'crossdb.config.js',
  'crossdb.config.cjs',
  'crossdb.config.json',
];

export async function loadCrossDbConfig(
  options: LoadConfigOptions = {},
): Promise<CrossDbConfig> {
  const cwd = options.cwd ?? process.cwd();
  const configPath = findConfigPath(cwd, options.configPath);
  if (!configPath) {
    fail(
      'PXDB_CONFIG_NOT_FOUND',
      `Could not find CrossDB config. Expected one of: ${defaultConfigNames.join(', ')}`,
    );
  }

  const mod = configPath.endsWith('.ts')
    ? await importTypeScriptConfig(configPath)
    : await import(pathToFileURL(configPath).href);
  const config = mod.default ?? mod.config ?? mod.crossDb;
  assertConfig(config, configPath);
  return config;
}

async function importTypeScriptConfig(configPath: string): Promise<{
  default?: unknown;
  config?: unknown;
  crossDb?: unknown;
}> {
  if (process.versions.bun) {
    return import(pathToFileURL(configPath).href);
  }

  const source = readFileSync(configPath, 'utf8');
  const transformed = `${configPrelude()}\n${source.replace(
    /import\s+\{[^}]*\bdefineCrossDb\b[^}]*\}\s+from\s+['"](?:@bunin\/prisma-pg-crossdb|prisma-pg-crossdb)['"];?/g,
    '',
  )}`;

  return import(
    `data:text/javascript;charset=utf-8,${encodeURIComponent(transformed)}`
  );
}

function configPrelude(): string {
  return `const defineCrossDb = (config) => config;
const env = (name) => {
  const value = process.env[name];
  if (!value) {
    throw new Error(\`Missing required environment variable: \${name}\`);
  }
  return value;
};`;
}

export function findConfigPath(
  cwd: string,
  explicitPath?: string,
): string | undefined {
  if (explicitPath) {
    const absolute = resolve(cwd, explicitPath);
    return existsSync(absolute) ? absolute : undefined;
  }

  for (const name of defaultConfigNames) {
    const candidate = resolve(cwd, name);
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

function assertConfig(
  value: unknown,
  configPath: string,
): asserts value is CrossDbConfig {
  if (!Array.isArray(value)) {
    fail(
      'PXDB_INVALID_CONFIG',
      `${configPath} must export defineCrossDb([...]) or a config array.`,
    );
  }

  const remoteNames = new Set<string>();
  for (const remote of value) {
    if (!remote || typeof remote !== 'object') {
      fail(
        'PXDB_INVALID_CONFIG',
        'Every remote config entry must be an object.',
      );
    }
    const item = remote as Partial<RemoteConfig>;
    if (!item.name || !/^[a-z][a-z0-9_]*$/i.test(item.name)) {
      fail(
        'PXDB_INVALID_CONFIG',
        'Remote name is required and must be identifier-like.',
      );
    }
    if (remoteNames.has(item.name)) {
      fail('PXDB_INVALID_CONFIG', `Duplicate remote name: ${item.name}`);
    }
    remoteNames.add(item.name);
    if (!item.url || typeof item.url !== 'string') {
      fail(
        'PXDB_INVALID_CONFIG',
        `Remote ${item.name} must provide a PostgreSQL url.`,
      );
    }
    if (
      !item.url.startsWith('postgres://') &&
      !item.url.startsWith('postgresql://')
    ) {
      fail(
        'PXDB_POSTGRES_ONLY',
        `Remote ${item.name} must use a PostgreSQL connection URL.`,
      );
    }
    if (!Array.isArray(item.tables) || item.tables.length === 0) {
      fail(
        'PXDB_INVALID_CONFIG',
        `Remote ${item.name} must list at least one table.`,
      );
    }
  }
}

export function defaultModelName(
  remote: RemoteConfig,
  table: TableConfig,
): string {
  const prefix = remote.modelPrefix ?? pascalCase(remote.name);
  return table.model ?? `${prefix}${pascalCase(table.table)}`;
}

export function activeSchemaName(remote: RemoteConfig): string {
  if (remote.activeSchema) {
    return remote.activeSchema;
  }
  const version = remote.version ?? process.env.PXDB_SCHEMA_VERSION ?? 'vdev';
  const normalized = version.startsWith('v') ? version : `v${version}`;
  return `xdb_${remote.name}_${normalized}`;
}

export function pascalCase(value: string): string {
  return value
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join('');
}
