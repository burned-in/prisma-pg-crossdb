export const CONTROL_SCHEMA = '_prisma_crossdb';

export function controlSchemaDdl(): string {
  return `CREATE SCHEMA IF NOT EXISTS "${CONTROL_SCHEMA}";

CREATE TABLE IF NOT EXISTS "${CONTROL_SCHEMA}"."migrations" (
  "id" text PRIMARY KEY,
  "checksum" text NOT NULL,
  "started_at" timestamptz NOT NULL DEFAULT now(),
  "finished_at" timestamptz,
  "applied_steps_count" integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS "${CONTROL_SCHEMA}"."remotes" (
  "name" text PRIMARY KEY,
  "server_name" text NOT NULL UNIQUE,
  "remote_schema" text NOT NULL DEFAULT 'public',
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "${CONTROL_SCHEMA}"."schema_versions" (
  "remote_name" text NOT NULL REFERENCES "${CONTROL_SCHEMA}"."remotes"("name") ON DELETE CASCADE,
  "version" text NOT NULL,
  "schema_name" text NOT NULL UNIQUE,
  "is_active" boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("remote_name", "version")
);

CREATE TABLE IF NOT EXISTS "${CONTROL_SCHEMA}"."mounted_tables" (
  "remote_name" text NOT NULL,
  "version" text NOT NULL,
  "remote_table" text NOT NULL,
  "local_schema" text NOT NULL,
  "column_signature" jsonb NOT NULL DEFAULT '[]'::jsonb,
  PRIMARY KEY ("remote_name", "version", "remote_table"),
  FOREIGN KEY ("remote_name", "version") REFERENCES "${CONTROL_SCHEMA}"."schema_versions"("remote_name", "version") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "${CONTROL_SCHEMA}"."model_mappings" (
  "model_name" text PRIMARY KEY,
  "remote_name" text NOT NULL,
  "remote_table" text NOT NULL,
  "local_schema" text NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "${CONTROL_SCHEMA}"."relations" (
  "name" text PRIMARY KEY,
  "from_ref" text NOT NULL,
  "to_ref" text NOT NULL,
  "kind" text NOT NULL CHECK ("kind" IN ('hasMany', 'hasOne')),
  "as_field" text NOT NULL,
  "back_as_field" text NOT NULL,
  "field_map" jsonb NOT NULL
);
`;
}
