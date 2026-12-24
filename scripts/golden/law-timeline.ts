// Bốn mốc luật lương: vùng I, 0 người phụ thuộc, đủ bảo hiểm
import assert from 'node:assert/strict';
import { computeLawTimeline, currentMilestone } from '@/lib/lawTimeline';

let n = 0;
const eq = (a: unknown, b: unknown, msg: string) => { assert.equal(a, b, msg); n++; };

// [lương, net nửa cuối 2026, net 2027]
for (const [gross, h2Net, netNext] of [
  [30_000_000, 26_215_000, 26_215_000],
  [106_200_000, 84_381_700, 84_381_700],
  [110_000_000, 87_041_700, 87_015_100],
  [120_000_000, 94_041_700, 93_987_100],
  [200_000_000, 146_110_150, 146_059_450],
]) {
  const t = computeLawTimeline({ grossMonthly: gross, dependents: 0 });
  const [, , h2, y2027] = t.points;
  eq(h2.net, h2Net, `${gross}: nửa cuối 2026`);
  eq(y2027.net, netNext, `${gross}: 2027`);
  eq(t.deltaVs2026, netNext - h2Net, `${gross}: chênh`);
}
const [, , h2, y2027] = computeLawTimeline({ grossMonthly: 120_000_000, dependents: 0 }).points;
eq(h2.insurance, 5_869_000, '120tr BH 2026');
eq(h2.tax, 20_089_300, '120tr thuế 2026');
eq(y2027.insurance, 5_947_000, '120tr BH 2027');
eq(y2027.tax, 20_065_900, '120tr thuế 2027');

eq(currentMilestone(new Date(2025, 11, 31)), 'y2025', 'cuối 2025');
eq(currentMilestone(new Date(2026, 5, 30)), 'h1-2026', '30/6/2026');
eq(currentMilestone(new Date(2026, 11, 24)), 'h2-2026', '24/12/2026');
eq(currentMilestone(new Date(2027, 0, 1, 0, 0)), 'y2027', '01/01/2027 00:00');

console.log(`lawTimeline golden OK: ${n} asserts`);
