import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = dirname(fileURLToPath(import.meta.url));
const appDir = dirname(currentDir);
const root = join(appDir, 'dist', 'client');

if (!existsSync(root)) {
  await import('./build.js');
}

const server = Bun.serve({
  hostname: process.env.HOST ?? '127.0.0.1',
  port: Number(process.env.PORT ?? 4173),
  async fetch(request) {
    const url = new URL(request.url);
    const pathname = url.pathname.endsWith('/')
      ? `${url.pathname}index.html`
      : url.pathname;
    const filePath = join(root, pathname.replace(/^\//, ''));
    const file = Bun.file(filePath);
    if (await file.exists()) {
      return new Response(file);
    }
    const fallback = Bun.file(
      join(root, pathname.replace(/^\//, ''), 'index.html'),
    );
    if (await fallback.exists()) {
      return new Response(fallback);
    }
    return new Response('Not found', { status: 404 });
  },
});

console.log(`Docs preview: http://localhost:${server.port}`);
