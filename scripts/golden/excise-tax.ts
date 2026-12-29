// Thuế TTĐB (Luật 66/2025/QH15, Luật 09/2026/QH16). Mọi phép tính ghim ngày tường minh.
import assert from 'node:assert/strict';
import {
  EXCISE_ITEMS,
  getExciseRate,
  calculateExcise,
  basePriceFromRetail,
  projectExcise,
} from '@/lib/exciseTaxCalculator';

let n = 0;
const eq = (a: unknown, b: unknown, msg: string) => { assert.deepEqual(a, b, msg); n++; };
const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);
const y2026 = d(2026, 7, 1), y2027 = d(2027, 7, 1), y2028 = d(2028, 7, 1), y2031 = d(2031, 7, 1);

const run = (itemId: string, unitPrice: number, date: Date) => {
  const r = calculateExcise({ itemId, unitPrice, quantity: 1, date });
  return [r.excise, r.vat, r.total];
};

eq(run('beer', 10_000, y2026), [6_500, 1_650, 18_150], 'bia 2026');
eq(run('beer', 10_000, y2027), [7_000, 1_700, 18_700], 'bia 2027');
eq(run('beer', 10_000, y2031), [9_000, 1_900, 20_900], 'bia 2031');
eq(run('cigarette', 10_000, y2026), [7_500, 1_750, 19_250], 'thuốc lá 2026');
eq(run('cigarette', 10_000, y2027), [9_500, 1_950, 21_450], 'thuốc lá 2027');
eq(run('cigarette', 10_000, y2031), [17_500, 2_750, 30_250], 'thuốc lá 2031');
eq(run('soft-drink', 8_000, y2026), [0, 800, 8_800], 'nước ngọt 2026');
eq(run('soft-drink', 8_000, y2027), [640, 864, 9_504], 'nước ngọt 2027');
eq(run('soft-drink', 8_000, y2028), [800, 880, 9_680], 'nước ngọt 2028');

eq(run('car-1500', 500_000_000, y2027)[0], 175_000_000, 'ô tô 1.5L');
eq(calculateExcise({ itemId: 'car-1500', unitPrice: 500_000_000, quantity: 1, date: y2027, powertrain: 'hybrid' }).excise, 122_500_000, 'hybrid');
eq(run('ev-9', 800_000_000, y2027)[0], 24_000_000, 'ô tô điện 2027');
eq(run('ev-9', 800_000_000, y2031)[0], 88_000_000, 'ô tô điện 2031');
eq(getExciseRate('ev-9', y2027, 'biofuel').rate, 0.03, 'xe điện không áp hệ số');
eq(getExciseRate('beer', y2027, 'hybrid').rate, 0.7, 'bia không áp hệ số');

eq(basePriceFromRetail({ itemId: 'beer', retailPrice: 18_150, date: y2026 }), 10_000, 'giá gốc từ giá lẻ');
eq(basePriceFromRetail({ itemId: 'cigarette', retailPrice: 21_450, date: y2027 }), 10_000, 'giá gốc có mức tuyệt đối');

const e10 = (date: Date) => calculateExcise({ itemId: 'e10', unitPrice: 15_000, quantity: 1, date });
eq(e10(d(2027, 2, 15)).excise, 0, 'E10 15/02/2027');
eq(e10(d(2027, 3, 31)).excise, 0, 'E10 31/3/2027');
eq(e10(d(2027, 4, 1)).excise, 1_050, 'E10 01/4/2027');
eq(e10(d(2026, 10, 31)).excise, 1_050, 'E10 31/10/2026');
eq(e10(d(2026, 11, 1)).excise, 0, 'E10 01/11/2026');
// 01/01/2027: BVMT E10 = 4.000 × 90% = 3.600; GTGT = (15.000 + 0 + 3.600) × 10% = 1.860
eq([e10(d(2026, 12, 31)).vat, e10(d(2027, 1, 1)).vat], [0, 1_860], 'GTGT xăng');
eq([e10(d(2026, 12, 31)).total, e10(d(2027, 1, 1)).total], [15_000, 20_460], 'giá lẻ xăng gồm BVMT');
eq(basePriceFromRetail({ itemId: 'e10', retailPrice: 20_460, date: d(2027, 1, 1) }), 15_000, 'giá gốc xăng trừ BVMT');
eq(getExciseRate('car-1500', y2027, 'hybrid').rate, 0.245, 'thuế suất hybrid không lẻ số thực');

const rows = projectExcise({ itemId: 'beer', retailPrice: 18_150, quantity: 2, fromDate: y2026, years: 6 });
eq(rows.map((r) => r.year), [2026, 2027, 2028, 2029, 2030, 2031], 'dự báo: năm');
eq([rows[0].retailPrice, rows[1].retailPrice, rows[5].retailPrice], [18_150, 18_700, 20_900], 'dự báo: giá lẻ');
eq(rows[1].total, 37_400, 'dự báo: nhân số lượng');

// Năm đầu không tính lùi về trước fromDate
const petrol = projectExcise({ itemId: 'petrol', retailPrice: 20_000, quantity: 1, fromDate: d(2026, 12, 24), years: 2 });
eq(petrol.map((r) => r.rate), [0, 0.1], 'dự báo xăng từ 24/12/2026');
eq(petrol[0].date, d(2026, 12, 24), 'dòng đầu tại fromDate');
// 01/7/2027: 20.000 + TTĐB 2.000 + BVMT 4.000 = 26.000; GTGT 2.600
eq(petrol.map((r) => r.retailPrice), [20_000, 28_600], 'giá xăng dự báo');
eq(projectExcise({ itemId: 'beer', retailPrice: 15_000, quantity: 1, fromDate: d(2027, 2, 15), years: 1 })[0].date, d(2027, 7, 1), 'dòng đầu tại 01/7');

eq(getExciseRate('beer', d(2025, 12, 31)), { rate: 0, absolute: 0 }, 'chưa tới bậc đầu');
eq(getExciseRate('khong-co', y2027), { rate: 0, absolute: 0 }, 'mã lạ');
eq(run('beer', NaN, y2027), [0, 0, 0], 'giá NaN');
eq(run('cigarette', -5, y2027)[0], 2_000, 'giá âm vẫn còn mức tuyệt đối');
eq(calculateExcise({ itemId: 'cigarette', unitPrice: 10_000, quantity: -1, date: y2027 }).total, 0, 'số lượng âm');
eq(basePriceFromRetail({ itemId: 'cigarette', retailPrice: 100, date: y2031 }), 0, 'sàn 0');
eq(projectExcise({ itemId: 'beer', retailPrice: NaN, quantity: 1, fromDate: y2026, years: -1 }), [], 'số năm âm');
eq(new Set(EXCISE_ITEMS.map((i) => i.id)).size, EXCISE_ITEMS.length, 'mã không trùng');

// 2027 fuel scenario reaches the environment tax; VAT stays 10%. 15,000 + 0 or 900, then x 1.1.
const scen = (fuelScenario: 'pa1' | 'pa2') => calculateExcise({ itemId: 'e10', unitPrice: 15_000, quantity: 1, date: d(2027, 2, 15), fuelScenario });
eq([scen('pa1').environment, scen('pa1').total], [0, 16_500], 'E10 pa1');
eq([scen('pa2').environment, scen('pa2').total], [900, 17_490], 'E10 pa2');

console.log(`excise-tax: ${n} ca đạt`);
