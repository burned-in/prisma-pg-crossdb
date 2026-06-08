export interface ColumnSignature {
  name: string;
  type: string;
  nullable: boolean;
}

export function serializeColumnSignature(columns: ColumnSignature[]): string {
  return JSON.stringify(
    columns
      .map((column) => ({
        name: column.name,
        nullable: column.nullable,
        type: column.type,
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  );
}
