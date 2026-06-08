// Minimal Node compatibility declarations so the prototype can typecheck before dev dependencies are installed.
// Projects that install devDependencies use @types/node for complete declarations.
declare const console: {
  error(...args: unknown[]): void;
  log(...args: unknown[]): void;
  warn(...args: unknown[]): void;
};

declare const process: {
  argv: string[];
  cwd(): string;
  env: Record<string, string | undefined>;
  exitCode?: number;
  versions: Record<string, string | undefined>;
};

declare class URL {
  constructor(input: string);
  hostname: string;
  password: string;
  pathname: string;
  port: string;
  username: string;
}

interface ImportMeta {
  url: string;
}

declare module 'node:child_process' {
  export interface ChildProcessLike {
    stdin?: { end(): void; write(value: string): void };
    on(event: 'error', listener: (error: Error) => void): void;
    on(event: 'exit', listener: (code: number | null) => void): void;
  }
  export function spawn(
    command: string,
    args?: string[],
    options?: unknown,
  ): ChildProcessLike;
}

declare module 'node:fs' {
  export function existsSync(path: string): boolean;
  export function mkdirSync(path: string, options?: unknown): void;
  export function mkdtempSync(prefix: string): string;
  export function readFileSync(path: string, encoding: string): string;
  export function readdirSync(path: string): string[];
  export function statSync(path: string): {
    isDirectory(): boolean;
    isFile(): boolean;
  };
  export function writeFileSync(path: string, content: string): void;
}

declare module 'node:os' {
  export function tmpdir(): string;
}

declare module 'node:path' {
  export function join(...paths: string[]): string;
  export function relative(from: string, to: string): string;
  export function resolve(...paths: string[]): string;
}

declare module 'node:url' {
  export function pathToFileURL(path: string): { href: string };
}
