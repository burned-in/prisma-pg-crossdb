import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const packageDirs = ['packages/pxdb'];
export const packageOrder = publishOrderFor(packageDirs);

export function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function packageNameFor(packageDir) {
  return readJson(join(packageDir, 'package.json')).name;
}

export function internalPackageNames() {
  return new Set(packageDirs.map((packageDir) => packageNameFor(packageDir)));
}

export function publishOrderFor(dirs) {
  const entries = dirs.map((dir) => ({
    dir,
    json: readJson(join(dir, 'package.json')),
  }));
  const dirByName = new Map(
    entries.map((entry) => [entry.json.name, entry.dir]),
  );
  const ordered = [];
  const state = new Map();

  for (const entry of entries) {
    visit(entry.dir, entries, dirByName, state, ordered);
  }

  return ordered;
}

function visit(dir, entries, dirByName, state, ordered) {
  const current = state.get(dir);
  if (current === 'visited') {
    return;
  }
  if (current === 'visiting') {
    throw new Error(`Circular internal package dependency detected at ${dir}`);
  }
  const entry = entries.find((candidate) => candidate.dir === dir);
  if (!entry) {
    throw new Error(`Unknown package directory: ${dir}`);
  }
  state.set(dir, 'visiting');
  for (const dependencyName of internalDependencyNames(entry.json)) {
    const dependencyDir = dirByName.get(dependencyName);
    if (dependencyDir) {
      visit(dependencyDir, entries, dirByName, state, ordered);
    }
  }
  state.set(dir, 'visited');
  ordered.push(dir);
}

function internalDependencyNames(packageJson) {
  const names = [];
  for (const field of [
    'dependencies',
    'devDependencies',
    'peerDependencies',
    'optionalDependencies',
  ]) {
    names.push(...Object.keys(packageJson[field] ?? {}));
  }
  return names;
}
