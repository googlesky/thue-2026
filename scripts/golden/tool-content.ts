// Copy of the 51 tool pages: shape, length, uniqueness and date-neutral wording.
import assert from 'node:assert/strict';
import { TOOL_CONTENT } from '@/lib/toolPageContent';
import { TAB_GROUPS } from '@/lib/tabCatalog';

const ids = TAB_GROUPS.flatMap((g) => g.tabs.map((t) => t.id));
const entries = Object.entries(TOOL_CONTENT);
assert.deepEqual(Object.keys(TOOL_CONTENT).sort(), [...ids].sort(), 'one entry per tab, none extra');
assert.equal(entries.length, 51);

const THREE = new Set([
  'settlement-check',
  'calculator', 'gross-net', 'annual-settlement', 'household-business',
  'tax-changes', 'salary-compare', 'excise-tax', 'environment-tax',
]);
const BANNED = /sắp|hiện nay|hiện hành|năm nay|năm sau|mới nhất|đang áp dụng|chưa ban hành|tính đến ngày|\p{Extended_Pictographic}/iu;

const ledes = new Set<string>();
const questions = new Set<string>();
for (const [id, { lede, faq }] of entries) {
  assert.ok(lede.length >= 90 && lede.length <= 155, `${id}: lede is ${lede.length} chars`);
  assert.ok(!ledes.has(lede), `${id}: duplicate lede`);
  ledes.add(lede);
  assert.equal(faq.length, THREE.has(id) ? 3 : 2, `${id}: question count`);
  assert.doesNotMatch(lede, BANNED, id);
  for (const { q, a } of faq) {
    assert.ok(q.endsWith('?'), `${id}: ${q}`);
    const key = q.toLocaleLowerCase('vi');
    assert.ok(!questions.has(key), `${id}: duplicate question ${q}`);
    questions.add(key);
    const words = a.trim().split(/\s+/).length;
    assert.ok(words <= 60, `${id}: answer has ${words} words (${q})`);
    assert.doesNotMatch(`${q} ${a}`, BANNED, id);
  }
}
assert.equal(questions.size, 111);
console.log(`tool-content: ${entries.length} pages, ${questions.size} questions`);
