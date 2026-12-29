// Golden: no wording that goes stale with the calendar, and no old site name, in shipped text
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const BANNED = [
  'nay và sắp tới', 'sắp đổi', 'Sắp áp dụng', 'Mốc mới', 'Nay ⇄ 2027',
  'Thuế2026', 'Tính Thuế TNCN 2026', 'hiện hành · đã có',
];

const files = [
  ...readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f)).map((f) => join('src', f)),
  'public/manifest.json',
  'public/sw.js',
];

const hits = files.flatMap((f) => {
  const text = readFileSync(f, 'utf8').normalize('NFC');
  return BANNED.filter((phrase) => text.includes(phrase)).map((phrase) => `${f}: "${phrase}"`);
});
assert.deepEqual(hits, [], `stale wording:\n${hits.join('\n')}`);

console.log(`wording guard OK: ${files.length} files`);
