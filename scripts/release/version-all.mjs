#!/usr/bin/env bun
import { readFileSync, writeFileSync } from 'node:fs';
import { packageDirs } from './package-list.mjs';

const version = process.argv[2];
if (!version) {
  console.error('Usage: bun scripts/release/version-all.mjs <version>');
  process.exit(1);
}

for (const packageDir of packageDirs) {
  const path = `${packageDir}/package.json`;
  const json = JSON.parse(readFileSync(path, 'utf8'));
  json.version = version;
  writeFileSync(path, `${JSON.stringify(json, null, 2)}\n`);
  console.log(`[version] ${json.name} -> ${version}`);
}
