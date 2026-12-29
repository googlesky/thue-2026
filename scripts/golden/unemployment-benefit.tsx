// Golden: unemployment benefit, Employment Law 74/2025/QH15 Articles 38-39. Function cases plus SSR smoke.
// Passes on all three clocks: real (2026), GOLDEN_NOW=2027-02-15T09:00 and 2027-04-01T09:00.
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { UnemploymentBenefit } from '@/components/UnemploymentBenefit';
import { formatNumber, type RegionType } from '@/lib/taxCalculator';
import { benefitByCapYear, benefitMonths, unemploymentBenefit } from '@/lib/unemploymentBenefit';

const regions: RegionType[] = [1, 2, 3, 4];
const dec2026 = new Date(2026, 11, 15);
const jan2027 = new Date(2027, 0, 15);

// averageSalary, paidMonths, region, lastMonth, uncapped, cap, monthly, months, total
const CASES: [number, number, RegionType, Date, number, number, number, number, number][] = [
  [30_000_000, 36, 1, dec2026, 18_000_000, 26_550_000, 18_000_000, 3, 54_000_000],
  [30_000_000, 36, 1, jan2027, 18_000_000, 28_500_000, 18_000_000, 3, 54_000_000],
  [50_000_000, 60, 1, dec2026, 30_000_000, 26_550_000, 26_550_000, 5, 132_750_000],
  [50_000_000, 60, 1, jan2027, 30_000_000, 28_500_000, 28_500_000, 5, 142_500_000],
  [12_000_000, 11, 1, jan2027, 7_200_000, 28_500_000, 7_200_000, 0, 0],
  [12_000_000, 12, 3, jan2027, 7_200_000, 22_250_000, 7_200_000, 3, 21_600_000],
  [45_000_000, 150, 4, jan2027, 27_000_000, 20_200_000, 20_200_000, 12, 242_400_000],
  [8_500_000, 100, 2, dec2026, 5_100_000, 23_650_000, 5_100_000, 8, 40_800_000],
  [44_250_000, 48, 1, dec2026, 26_550_000, 26_550_000, 26_550_000, 4, 106_200_000],
  [47_500_000, 48, 1, jan2027, 28_500_000, 28_500_000, 28_500_000, 4, 114_000_000],
  [200_000_000, 500, 1, jan2027, 120_000_000, 28_500_000, 28_500_000, 12, 342_000_000],
  [0, 36, 1, jan2027, 0, 28_500_000, 0, 3, 0],
];
for (const [averageSalary, paidMonths, region, lastMonth, uncapped, cap, monthly, months, total] of CASES) {
  assert.deepEqual(
    unemploymentBenefit({ averageSalary, paidMonths, region, lastMonth }),
    { uncapped, cap, monthly, months, total, capped: uncapped > cap },
    `${averageSalary} / ${paidMonths} months / region ${region}`,
  );
}

for (const [paid, months] of [
  [-5, 0], [0, 0], [11, 0], [11.9, 0], [12, 3], [36, 3], [47, 3], [47.5, 3], [48, 4], [59, 4], [60, 5],
  [143, 11], [144, 12], [200, 12], [500, 12],
]) {
  assert.equal(benefitMonths(paid), months, `${paid} paid months`);
}

assert.deepEqual(
  regions.map((region) => {
    const both = benefitByCapYear({ averageSalary: 1, paidMonths: 12, region });
    return [both.in2026.cap, both.from2027.cap];
  }),
  [[26_550_000, 28_500_000], [23_650_000, 25_400_000], [20_700_000, 22_250_000], [18_500_000, 20_200_000]],
);
// The two caps only change the answer when 60% of the salary is above the 2026 cap
const same = benefitByCapYear({ averageSalary: 44_250_000, paidMonths: 48, region: 1 });
assert.equal(same.in2026.total, same.from2027.total);
const differs = benefitByCapYear({ averageSalary: 45_000_000, paidMonths: 48, region: 1 });
assert.deepEqual([differs.in2026.monthly, differs.from2027.monthly], [26_550_000, 27_000_000]);

// SSR with the defaults: 30M, 36 months, region I. Below every known cap, so these strings never move.
const html = renderToString(<UnemploymentBenefit />).replace(/<!-- -->/g, '');
const now = new Date();
const { cap } = unemploymentBenefit({ averageSalary: 30_000_000, paidMonths: 36, region: 1, lastMonth: now });
for (const text of ['54.000.000 đ', '18.000.000', 'Chưa chạm mức trần', `${formatNumber(cap)} đ`, '26.550.000', '28.500.000']) {
  assert.ok(html.includes(text), `missing "${text}"`);
}
assert.ok(!/\p{Extended_Pictographic}/u.test(html), 'no emoji');
const fields = [...html.matchAll(/<(input|select)\b([^>]*)>/g)];
assert.equal(fields.length, 4);
for (const [, tag, attrs] of fields) {
  const id = attrs.match(/\bid="([^"]+)"/)?.[1];
  assert.ok(id && html.includes(`for="${id}"`), `${tag} without a label`);
}

console.log('unemployment benefit golden OK');
