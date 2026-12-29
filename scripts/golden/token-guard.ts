// Colour token guard: UI code must use the payslip tokens (primary, paper, line, seal, rise),
// never stock Tailwind palettes or gradient utilities. Hex values are not scanned (print output, charts).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const OFF_SYSTEM =
  /(?:bg|text|border(?:-[trblxy])?|ring|ring-offset|divide|from|via|to|fill|stroke|outline|decoration|placeholder|accent|caret|shadow)-(?:gray|slate|zinc|neutral|stone|red|rose|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink)-\d{2,3}|bg-gradient-to-/;

const root = process.cwd();
const offenders: string[] = [];
for (const entry of readdirSync(join(root, 'src'), { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !/\.(tsx?|css)$/.test(entry.name)) continue;
  const path = join(entry.parentPath, entry.name);
  const file = relative(root, path);
  readFileSync(path, 'utf8').split('\n').forEach((line, i) => {
    const hit = OFF_SYSTEM.exec(line);
    if (hit) offenders.push(`${file}:${i + 1} ${hit[0]}`);
  });
}

assert.equal(offenders.length, 0, `off-system colour classes:\n${offenders.join('\n')}`);
