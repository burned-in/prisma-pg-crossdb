import { activeSchemaName, type RemoteConfig } from '../config.js';

export const REDACTED_PASSWORD_PLACEHOLDER = `$` + `{PXDB_REMOTE_PASSWORD}`;

export interface FdwSqlOptions {
  redactSecrets?: boolean;
}

export function fdwServerName(remoteName: string): string {
  return `pxdb_${remoteName}`;
}

export function renderFdwSql(
  remotes: RemoteConfig[],
  options: FdwSqlOptions = {},
): string {
  const statements = ['CREATE EXTENSION IF NOT EXISTS postgres_fdw;'];

  for (const remote of remotes) {
    statements.push(renderRemoteFdwSql(remote, options));
  }

  return `${statements.join('\n\n')}\n`;
}

export function renderRemoteFdwSql(
  remote: RemoteConfig,
  options: FdwSqlOptions = {},
): string {
  const url = new URL(remote.url);
  const port = url.port || '5432';
  const dbname = url.pathname.replace(/^\//, '');
  const remoteSchema = remote.remoteSchema ?? 'public';
  const localSchema = activeSchemaName(remote);
  const serverName = fdwServerName(remote.name);
  const user = decodeURIComponent(url.username || '');
  const password = options.redactSecrets
    ? REDACTED_PASSWORD_PLACEHOLDER
    : decodeURIComponent(url.password || '');
  const tableList = remote.tables
    .map((table) => quoteIdent(table.table))
    .join(', ');

  return `CREATE SERVER IF NOT EXISTS ${quoteIdent(serverName)}
FOREIGN DATA WRAPPER postgres_fdw
OPTIONS (
  host ${quoteLiteral(url.hostname)},
  dbname ${quoteLiteral(dbname)},
  port ${quoteLiteral(port)}
);

CREATE USER MAPPING IF NOT EXISTS FOR CURRENT_USER
SERVER ${quoteIdent(serverName)}
OPTIONS (
  user ${quoteLiteral(user)},
  password ${quoteLiteral(password)}
);

CREATE SCHEMA IF NOT EXISTS ${quoteIdent(localSchema)};

IMPORT FOREIGN SCHEMA ${quoteIdent(remoteSchema)}
LIMIT TO (${tableList})
FROM SERVER ${quoteIdent(serverName)}
INTO ${quoteIdent(localSchema)};`;
}

export function quoteIdent(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

export function quoteLiteral(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}
