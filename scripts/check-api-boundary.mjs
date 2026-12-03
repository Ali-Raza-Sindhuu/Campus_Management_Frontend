import { readdir, readFile } from 'node:fs/promises';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = resolve(root, 'src');
const allowedRoot = resolve(sourceRoot, 'shared', 'api');
const sourceExtensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);
const forbiddenPatterns = [
  /(^|[^\w$])fetch\s*\(/,
  /\baxios\s*(?:\.|\()/,
  /\bnew\s+XMLHttpRequest\s*\(/,
];
const violations = [];

async function scan(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const filePath = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      await scan(filePath);
      continue;
    }
    if (!sourceExtensions.has(extname(entry.name)) || filePath.startsWith(`${allowedRoot}${sep}`)) continue;
    const contents = await readFile(filePath, 'utf8');
    const lines = contents.split(/\r?\n/);
    lines.forEach((line, index) => {
      if (forbiddenPatterns.some((pattern) => pattern.test(line))) {
        violations.push(`${relative(root, filePath)}:${index + 1}: ${line.trim()}`);
      }
    });
  }
}

await scan(sourceRoot);
if (violations.length) {
  console.error('Backend HTTP calls are only allowed in src/shared/api:');
  for (const violation of violations) console.error(`  ${violation}`);
  process.exitCode = 1;
} else {
  console.log('API boundary check passed: no fetch/axios/XMLHttpRequest outside src/shared/api.');
}
