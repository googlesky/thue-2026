// Thuế BVMT (NQ 579/2018, mức giảm đến hết 2026). Mọi phép tính ghim ngày tường minh.
import assert from 'node:assert/strict';
import {
  ENVIRONMENT_ITEMS,
  ENVIRONMENT_TAX_DRAFT_NOTE,
  getEnvironmentTaxRate,
  calculateEnvironmentTax,
} from '@/lib/environmentTaxCalculator';

let n = 0;
const eq = (a: unknown, b: unknown, msg: string) => { assert.deepEqual(a, b, msg); n++; };
const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);
const dec26 = d(2026, 12, 31), jan27 = d(2027, 1, 1);
const tax = (itemId: string, quantity: number, date: Date) => calculateEnvironmentTax({ itemId, quantity, date });

eq([tax('e10', 40, dec26), tax('e10', 40, jan27)], [0, 144_000], 'E10 40 lít');
eq(tax('diesel', 100, jan27), 200_000, 'diesel');
eq([tax('plastic-bag', 2, dec26), tax('plastic-bag', 2, jan27)], [100_000, 100_000], 'túi ni lông');
eq([tax('lubricant', 4, dec26), tax('lubricant', 4, jan27)], [4_000, 8_000], 'dầu nhờn');
eq(getEnvironmentTaxRate('e5', jan27), 3_800, 'E5');
eq(getEnvironmentTaxRate('khong-co', jan27), 0, 'mã lạ');
eq([tax('diesel', NaN, jan27), tax('diesel', -1, jan27)], [0, 0], 'số lượng xấu');
eq(new Set(ENVIRONMENT_ITEMS.map((i) => i.id)).size, ENVIRONMENT_ITEMS.length, 'mã không trùng');
eq(ENVIRONMENT_TAX_DRAFT_NOTE.includes('Dự thảo'), true, 'ghi rõ dự thảo');

// 2027 fuel scenarios (spec 1.3): draft windows run 01/01 to 31/3/2027. E10 = 90% fossil: 4,000 -> 3,600; 1,000 -> 900.
const rate = (id: string, date: Date, s?: 'law' | 'pa1' | 'pa2') => getEnvironmentTaxRate(id, date, s);
const jan15 = d(2027, 1, 15), apr15 = d(2027, 4, 15);
eq([rate('e10', jan15), rate('e10', jan15, 'pa1'), rate('e10', jan15, 'pa2')], [3_600, 0, 900], 'E10 in the draft window');
eq(rate('e10', apr15, 'pa1'), 3_600, 'E10 after the window');
eq([rate('e10', d(2027, 3, 31), 'pa1'), rate('e10', d(2027, 4, 1), 'pa1')], [0, 3_600], 'window boundary');
eq(rate('e10', dec26, 'pa2'), 0, 'before the window');
eq(rate('diesel', jan15, 'pa2'), 0, 'diesel pa2');
eq(rate('lubricant', jan15, 'pa1'), 2_000, 'lubricant is not in the draft');
eq(calculateEnvironmentTax({ itemId: 'e5', quantity: 10, date: jan15, scenario: 'pa2' }), 9_500, 'E5 pa2 amount');

console.log(`environment-tax: ${n} ca đạt`);
