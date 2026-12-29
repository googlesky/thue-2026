// Three comparison screens: 2026 ⇄ 2027, regions, household business by year.
// Server render only (before mount), so results must not depend on the clock.
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import TaxChangesOverview from '@/components/TaxChangesOverview/TaxChangesOverview';
import RegionComparison from '@/components/RegionComparison';
import { BusinessYearCompare } from '@/components/BusinessYearCompare';
import { DEFAULT_INSURANCE_OPTIONS } from '@/lib/taxCalculator';
import { LAW_CHANGES } from '@/lib/lawChanges';
import { toolHref } from '@/lib/toolPages';

let n = 0;
const ok = (v: unknown, msg: string) => { assert.ok(v, msg); n++; };
const html = (el: React.ReactElement) => renderToStaticMarkup(el).replace(/\u00a0/g, ' ');
const count = (s: string, part: string) => s.split(part).length - 1;
const inOrder = (s: string, parts: string[]) => {
  const at = parts.map((p) => s.indexOf(p));
  return at.every((v, i) => v >= 0 && (i === 0 || v > at[i - 1]));
};

// ===== 2026 ⇄ 2027 =====
const changes = html(<TaxChangesOverview />);
ok(changes.includes('cả năm 2027 chi thêm 2.352.951 đ, trong đó 178.200 đ còn chờ nghị quyết.'), 'wallet verdict');
ok(inOrder(changes, ['>Kết luận<', 'Cùng món đồ, từ 01/01/2027 trả thêm', '<figure', 'Thuế nào đổi, đổi bao nhiêu']), 'verdict, same items, figures, ledger');
for (const extra of ['+18.519 đ', '+454 đ', '+800 đ', '+2.200 đ']) ok(changes.includes(extra), `same item ${extra}`);
ok(count(changes, '<figure') === 8, '8 figures');
const fuelVat = changes.split('<figure').find((s) => s.includes('GTGT với xăng</figcaption>'))!.split('</figure>')[0];
ok(fuelVat.includes('không thu') && !fuelVat.includes('>0%<'), 'no 0% for fuel VAT');
// petrol + diesel rows in the ledger, plus the environment tax figure
ok(count(changes, 'Chờ nghị quyết') === 3, 'pending stamps');
ok(!changes.includes('href="#'), 'no hash links');
const rows = LAW_CHANGES.filter((g) => g.effective >= '2026-11-01' || (g.until ?? '') >= '2026-11-01').flatMap((g) => g.items);
ok(count(changes, '>Tính thử<') === rows.filter((i) => i.tab).length, 'every current row keeps its link in the DOM');
for (const item of rows) ok(!item.tab || changes.includes(`href="${toolHref(item.tab)}"`), `link to ${item.tab}`);
for (const item of rows) ok(changes.includes(item.label), `row in DOM: ${item.label}`);
ok(count(changes, '<details') >= 6 && /<details[^>]* open=""/.test(changes), 'far groups are collapsed');
ok(!/NaN|undefined|Infinity/.test(changes), 'no broken numbers');

// ===== Regions =====
const region = (grossIncome: number) => html(
  <RegionComparison
    onStateChange={() => {}}
    sharedState={{
      grossIncome, dependents: 0, otherDeductions: 0, hasInsurance: true,
      insuranceOptions: DEFAULT_INSURANCE_OPTIONS, region: 1, pensionContribution: 0,
    }}
  />
);
const low = region(30_000_000);
ok(low.includes('Lương 30.000.000 đ: thực nhận như nhau ở cả 4 vùng, 26.215.000 đ/tháng.'), 'equal verdict');
ok(count(low, '<figure') === 1, 'no equal bars: only the minimum wage figure');
ok(low.includes('5.700.000') && low.includes('▲ +390.000'), 'region I minimum wage and raise');
ok(low.includes('Năm 2026') && low.includes('Từ 01/01/2027') && low.includes('106.200.000') && low.includes('114.000.000'), 'fixed 2026 and 2027 columns');
ok(low.includes('>Cả 4 vùng</th>'), 'one detail column when all regions are equal');
ok(count(low, 'aria-pressed=') === 4 && count(low, 'aria-pressed="true"') === 1, 'four region buttons');
const mid = region(110_000_000);
ok(mid.includes('Lương 110.000.000 đ: Vùng IV thực nhận nhiều hơn Vùng I 204.400 đ/tháng (2.452.800 đ/năm), vì trần đóng BHTN thấp hơn.'), '110m verdict');
const high = region(200_000_000);
ok(high.includes('Vùng IV thực nhận nhiều hơn Vùng I 215.800 đ/tháng (2.589.600 đ/năm)'), '200m verdict');
ok(count(high, '<figure') === 2 && high.includes('Lương của bạn: 200.000.000 đ'), 'cap figure with salary marker');
for (const s of [low, mid, high]) ok(!/NaN|undefined|Infinity/.test(s) && !s.includes('recharts'), 'clean render');

// ===== Household business by year =====
const tax = (year: number, pit: number, vat: number) => ({
  year, pitBeforeReduction: pit, pitReduction: pit * 0.3, vat, total: pit * 0.7 + vat,
});
const years = (data: ReturnType<typeof tax>[]) => html(<BusinessYearCompare data={data} />);
const more = years([tax(2026, 10e6, 5e6), tax(2027, 20e6, 5e6)]);
ok(more.includes('Năm 2027 nộp 19.000.000 đ, nhiều hơn năm 2026 7.000.000 đ.'), 'higher year verdict');
ok(inOrder(more, ['>Kết luận<', '<figure', '<table']), 'verdict, figure, table');
ok(count(more, 'title="TNCN sau giảm: ') === 2 && count(more, 'title="GTGT: ') === 2, 'two segments per year');
ok(more.includes('title="TNCN sau giảm: 14.000.000 đ"'), 'PIT after reduction');
ok(years([tax(2026, 20e6, 5e6), tax(2027, 10e6, 5e6)]).includes('Năm 2027 nộp 12.000.000 đ, ít hơn năm 2026 7.000.000 đ.'), 'lower year verdict');
ok(years([tax(2026, 10e6, 5e6), tax(2027, 10e6, 5e6)]).includes('Thuế như nhau qua các năm: 12.000.000 đ.'), 'same tax verdict');
ok(!years([tax(2026, 0, 0), tax(2027, 0, 0)]).includes('<figure'), 'equal totals draw no bars');

console.log(`compare-a-render: ${n} asserts OK`);
