#!/usr/bin/env bun
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';

const external = ['prisma', '@prisma/client'];

const packages = [
  {
    root: 'packages/pxdb',
    entries: {
      index: 'src/index.ts',
      'package-manager': 'src/package-manager.ts',
      'db/control-schema': 'src/db/control-schema.ts',
      'db/fdw': 'src/db/fdw.ts',
      'prisma/build': 'src/prisma/build.ts',
    },
    bins: {
      pxdb: 'src/cli.ts',
    },
  },
];

for (const pkg of packages) {
  removeStaleBuildInfo(join(pkg.root, 'dist', 'tsconfig.tsbuildinfo'));

  for (const [name, entry] of Object.entries(pkg.entries)) {
    await buildOne({
      entry: join(pkg.root, entry),
      outfile: join(pkg.root, 'dist', 'mjs', `${name}.mjs`),
      format: 'esm',
    });
    await buildOne({
      entry: join(pkg.root, entry),
      outfile: join(pkg.root, 'dist', 'cjs', `${name}.cjs`),
      format: 'cjs',
    });
  }

  for (const [name, entry] of Object.entries(pkg.bins ?? {})) {
    const outfile = join(pkg.root, 'dist', 'bin', `${name}.js`);
    await buildOne({
      entry: join(pkg.root, entry),
      outfile,
      format: 'esm',
    });
    ensureShebang(outfile);
    chmodSync(outfile, 0o755);
  }
}

async function buildOne({ entry, outfile, format }) {
  mkdirSync(dirname(outfile), { recursive: true });
  const result = await Bun.build({
    entrypoints: [entry],
    external,
    format,
    minify: false,
    outdir: dirname(outfile),
    packages: 'external',
    sourcemap: 'external',
    target: 'node',
    naming: outfile.slice(outfile.lastIndexOf('/') + 1),
  });

  if (!result.success) {
    for (const log of result.logs) {
      console.error(log);
    }
    throw new Error(`Bun build failed for ${entry} (${format})`);
  }
}

function ensureShebang(path) {
  const content = readFileSync(path, 'utf8');
  if (content.startsWith('#!/usr/bin/env node')) {
    return;
  }
  writeFileSync(path, `#!/usr/bin/env node\n${content}`);
}

function removeStaleBuildInfo(path) {
  if (existsSync(path)) {
    unlinkSync(path);
  }
}
