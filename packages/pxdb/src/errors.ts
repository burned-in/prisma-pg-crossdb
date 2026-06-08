export class PxdbError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'PxdbError';
    this.code = code;
  }
}

export function fail(code: string, message: string): never {
  throw new PxdbError(code, message);
}
