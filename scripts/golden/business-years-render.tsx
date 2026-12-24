// SSR hộ kinh doanh, cho thuê, content creator: năm mặc định theo đồng hồ (chặn 2026–2028),
// bảng so sánh đúng cột, không NaN. Chạy được ở cả đồng hồ thật và GOLDEN_NOW.
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { HouseholdBusinessTaxCalculator } from '@/components/HouseholdBusinessTaxCalculator/HouseholdBusinessTaxCalculator';
import RentalIncomeTaxCalculator from '@/components/RentalIncomeTaxCalculator/RentalIncomeTaxCalculator';
import ContentCreatorTax from '@/components/ContentCreatorTax/ContentCreatorTax';
import { BusinessYearCompare } from '@/components/BusinessYearCompare';
import { getDefaultBusinessYear } from '@/lib/householdBusinessTaxCalculator';
import { getReferenceDate } from '@/lib/taxCalculator';

const now = new Date();
const year = Math.min(2028, Math.max(2026, now.getFullYear()));
assert.equal(getDefaultBusinessYear(), year);
assert.equal(getDefaultBusinessYear(new Date(2025, 0, 1)), 2026);
assert.equal(getDefaultBusinessYear(new Date(2031, 0, 1)), 2028);
assert.deepEqual(getReferenceDate(2027, new Date(2027, 1, 15)), new Date(2027, 1, 15));
assert.deepEqual(getReferenceDate(2025, new Date(2027, 1, 15)), new Date(2025, 11, 31));

const all = ['2025', '2026', '2027', '2028'];
for (const [C, columns, selected] of [
  [HouseholdBusinessTaxCalculator, all, new RegExp(`Kết quả tính thuế năm ${year}`)],
  [RentalIncomeTaxCalculator, all, new RegExp(`<option value="${year}" selected=""`)],
  [ContentCreatorTax, all.slice(1), new RegExp(`Doanh thu năm ${year} không phải nộp thuế`)],
] as const) {
  const html = renderToString(<C />).replace(/<!-- -->/g, '');
  assert.ok(selected.test(html), `${C.name}: mặc định ${year}`);
  assert.ok(!html.includes('NaN'), `${C.name}: không NaN`);
  const head = html.match(/<thead>(.*?)<\/thead>/g)!.at(-1)!;
  assert.deepEqual([...head.matchAll(/<th[^>]*>(\d{4})<\/th>/g)].map((m) => m[1]), columns, `${C.name}: cột so sánh`);
}

// Bắt buộc tính theo lợi nhuận mà chưa nhập chi phí: phải cảnh báo số thuế đang cao hơn thực tế
const tax = (y: number, total: number) => ({ year: y, pitBeforeReduction: total, pitReduction: 0, vat: 0, total });
const data = [tax(2025, 350e6), tax(2026, 795e6), tax(2027, 306e6), tax(2028, 330e6)];
const compare = (missing?: number[]) =>
  renderToString(<BusinessYearCompare data={data} missingExpenseYears={missing} />).replace(/<!-- -->/g, '');
assert.ok(compare([2026]).includes('Chưa nhập chi phí nên thuế TNCN năm 2026'));
assert.ok(!compare().includes('Chưa nhập chi phí'));
assert.ok(compare().includes('Năm 2025: tổng thuế 350.000.000'), 'mobile vẫn có số năm 2025');
console.log('BUSINESS YEARS RENDER OK');
