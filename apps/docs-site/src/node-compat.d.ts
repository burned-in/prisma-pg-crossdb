declare const console: {
  log(...args: unknown[]): void;
};

declare class URL {
  constructor(input: string);
  pathname: string;
}

declare class Response {
  constructor(body?: unknown, init?: { status?: number });
}

declare type Request = {
  readonly url: string;
};

declare module 'bun:test' {
  export function describe(name: string, fn: () => void): void;
  export function test(name: string, fn: () => void): void;
  export function expect(value: unknown): {
    toBe(expected: unknown): void;
    toEqual(expected: unknown): void;
    toHaveLength(expected: number): void;
  };
}

declare const Bun: {
  file(path: string): { exists(): Promise<boolean> };
  build(options: {
    entrypoints: string[];
    outdir: string;
    target?: 'browser' | 'bun' | 'node';
    format?: 'esm' | 'cjs' | 'iife';
    minify?: boolean;
    naming?: string;
  }): Promise<{ success: boolean; logs: unknown[] }>;
  serve(options: {
    hostname?: string;
    port: number;
    fetch(request: Request): Promise<Response> | Response;
  }): { port: number };
};

declare const process: {
  env: Record<string, string | undefined>;
};

declare module 'node:fs' {
  export function existsSync(path: string): boolean;
  export function mkdirSync(path: string, options?: unknown): void;
  export function rmSync(path: string, options?: unknown): void;
  export function writeFileSync(path: string, content: string): void;
}

declare module 'node:path' {
  export function dirname(path: string): string;
  export function join(...paths: string[]): string;
}

declare module 'node:url' {
  export function fileURLToPath(url: string): string;
}

interface ImportMeta {
  url: string;
}
