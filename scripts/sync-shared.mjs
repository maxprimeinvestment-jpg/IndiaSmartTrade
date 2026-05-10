#!/usr/bin/env node
// Copies repo-root `shared/` into a target app's `src/_shared/`.
// Usage: node scripts/sync-shared.mjs <app-relative-path>
//   e.g. node ../scripts/sync-shared.mjs backend
//        node ../scripts/sync-shared.mjs frontend-user
// Run before build/dev so each app has a self-contained src/ tree.

import { cp, rm, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');
const sharedDir = join(repoRoot, 'shared');

const appArg = process.argv[2];
if (!appArg) {
  console.error('Usage: node sync-shared.mjs <app-folder> (e.g. backend, frontend-user, frontend-admin)');
  process.exit(1);
}

const targetApp = resolve(repoRoot, appArg);
if (!existsSync(targetApp)) {
  console.error(`App folder not found: ${targetApp}`);
  process.exit(1);
}

const target = join(targetApp, 'src', '_shared');

await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
await cp(sharedDir, target, { recursive: true });

console.log(`[sync-shared] ${appArg}/src/_shared/ updated from shared/`);
