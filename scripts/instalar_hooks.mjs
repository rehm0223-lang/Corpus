#!/usr/bin/env node
/**
 * Configura automáticamente los Git hooks compartidos (.githooks) en el clon local
 * para que tanto los compañeros en Claude Code como en Antigravity o terminal
 * ejecuten el análisis y test del README al hacer commit o push.
 */

import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

export function instalarHooks(rootDir = ROOT) {
  const gitDir = path.join(rootDir, '.git');
  const hooksDir = path.join(rootDir, '.githooks');
  if (!fs.existsSync(gitDir) || !fs.existsSync(hooksDir)) {
    return false;
  }
  execSync('git config core.hooksPath .githooks', { cwd: rootDir, stdio: 'ignore' });
  for (const hook of ['pre-commit', 'pre-push']) {
    const p = path.join(hooksDir, hook);
    if (fs.existsSync(p)) {
      try {
        fs.chmodSync(p, 0o755);
      } catch {
        // En Windows chmod es no-op
      }
    }
  }
  return true;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const ok = instalarHooks(ROOT);
  if (ok) {
    console.log('[OK] Git hooks (.githooks/pre-commit y .githooks/pre-push) activados en este repositorio.');
  } else {
    console.log('[INFO] No se encontró directorio .git o .githooks.');
  }
}
