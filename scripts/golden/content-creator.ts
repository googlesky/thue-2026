import assert from 'node:assert/strict';
import { calculateContentCreatorTax, spreadAnnual, PLATFORMS } from '@/lib/contentCreatorTaxCalculator';

let n = 0;
const eq = (a: unknown, b: unknown, msg: string) => { assert.deepEqual(a, b, msg); n++; };
const flat = (monthly: number) => Array(12).fill(monthly);
const run = (year: number, platforms: [string, number[]][], isRegisteredBusiness = false, annualExpenses = 0) =>
  calculateContentCreatorTax({ year, platforms: platforms.map(([platformId, monthlyIncome]) => ({ platformId, monthlyIncome })), isRegisteredBusiness, annualExpenses });

// C1: nội dung số 1,5 tỷ: TNCN (1,5 - 1) tỷ x 5% = 25tr, giảm 30% -> 17,5tr; GTGT 1,5 tỷ x 4% = 60tr
// Theo quý (125tr/tháng): lũy kế Q1 375tr, Q2 750tr (chưa vượt) -> 0; Q3 1,125 tỷ -> 4,375tr + 45tr = 49,375tr; Q4 28,125tr
const c1 = run(2026, [['youtube', flat(125e6)]]);
eq([c1.pitAmount, c1.vatAmount, c1.totalTaxDue, c1.method], [17_500_000, 60_000_000, 77_500_000, 'khoan'], 'C1 nội dung số 1,5 tỷ');
eq(c1.quarters.map(q => q.tax), [0, 0, 49_375_000, 28_125_000], 'C1 nghĩa vụ từ quý vượt ngưỡng');
eq(c1.totalWithheld, 0, 'C1 nền tảng nước ngoài không khấu trừ 10%');

// C2: YouTube 1,2 tỷ + Shopee 0,6 tỷ: trừ ngưỡng vào nội dung số (5%) trước -> YT 0,2 tỷ x 5% = 10tr; Shopee 0,6 tỷ x 2% = 12tr
// Sau giảm 30%: 7tr + 8,4tr = 15,4tr. GTGT 1,8 tỷ x 4% = 72tr. Khấu trừ 10% Shopee (50tr/tháng) = 60tr - KHÔNG trừ vào thuế kinh doanh
const c2 = run(2026, [['youtube', flat(100e6)], ['shopee', flat(50e6)]]);
eq([c2.pitAmount, c2.vatAmount, c2.totalTaxDue], [15_400_000, 72_000_000, 87_400_000], 'C2 hai nhóm tỷ lệ');
eq(c2.totalIncomeByPlatform.map(p => p.thresholdDeduction), [1e9, 0], 'C2 phân bổ ngưỡng');
eq(c2.totalWithheld, 60_000_000, 'C2 khấu trừ 10% tách riêng');
eq(run(2026, [['youtube', flat(100e6)], ['shopee', flat(50e6)]], true).totalWithheld, 0, 'C2 đã ĐKKD: không khấu trừ tiền công');

// C3: đúng 1 tỷ -> không thuế, không có thuế quý
const c3 = run(2026, [['tiktok', spreadAnnual(1e9)]]);
eq([c3.isExempt, c3.totalTaxDue, c3.quarters.map(q => q.tax)], [true, 0, [0, 0, 0, 0]], 'C3 ngưỡng');

// C4: 2026, YouTube 4,8 tỷ stays on the percentage method (CV 9929): (4,8 - 1) tỷ x 5% = 190tr, 30% cut -> 133tr; VAT 4% = 192tr
// Cumulative: 1,2 tỷ -> 48tr + 7tr = 55tr; 2,4 tỷ -> 96 + 49 = 145tr; 3,6 tỷ -> 144 + 91 = 235tr; 4,8 tỷ -> 325tr
const c4 = run(2026, [['youtube', flat(400e6)]], false, 1.2e9);
eq([c4.method, c4.pitAmount, c4.vatAmount], ['khoan', 133_000_000, 192_000_000], 'C4 2026 above 3 tỷ keeps percentage');
eq(c4.quarters.map(q => q.tax), [55e6, 90e6, 90e6, 90e6], 'C4 quarterly');
eq(c4.recommendations.find(r => r.id === 'percentage-2026')?.description.includes('9929'), true, 'C4 condition note');

// C4b: 2026, 12 tỷ stays on percentage but loses the 30% cut for the year, so early quarters must not get it either
// Cumulative VAT 4% + PIT (DT - 1 tỷ) x 5%: 220tr, 490tr, 760tr, 1.030tr
const c4b = run(2026, [['youtube', flat(1e9)]]);
eq([c4b.method, c4b.pitReduction, c4b.totalTaxDue], ['khoan', 0, 1030e6], 'C4b no cut above 10 tỷ');
eq(c4b.quarters.map(q => q.tax), [220e6, 270e6, 270e6, 270e6], 'C4b quarters use the full-year reduction rate');

// C5: 2025: ngưỡng 100tr, 2% + 5% trên toàn bộ doanh thu
const c5 = run(2025, [['youtube', spreadAnnual(200e6)]]);
eq([c5.pitAmount, c5.vatAmount], [4_000_000, 10_000_000], 'C5 năm 2025');

// C6: ngưỡng khấu trừ theo tháng chi trả: 3tr/tháng -> T1-T6 (ngưỡng 2tr) bị khấu trừ 300k; T7-T12 (5tr) không
const c6 = run(2026, [['lazada', flat(3e6)]]);
eq([c6.totalWithheld, c6.quarters.map(q => q.withheld)], [1_800_000, [900_000, 900_000, 0, 0]], 'C6 ngưỡng 2tr -> 5tr');

// C7: chia năm -> tháng khớp tổng
const s = spreadAnnual(1_000_000_001);
eq([s.reduce((a, b) => a + b, 0), s.every(v => v >= 0)], [1_000_000_001, true], 'C7 tổng tháng = năm');

// C8: hạn quý = ngày cuối cùng tháng đầu quý sau
eq(c1.quarters.map(q => q.deadline), ['04/05/2026', '31/07/2026', '02/11/2026', '01/02/2027'], 'C8 hạn quý');

// C9: không còn văn bản lỗi thời
const text = JSON.stringify([c1, c2, c3, c4, c6].map(r => r.recommendations));
eq(['7% trên toàn bộ', '500 triệu', 'Ngày 30 tháng đầu', 'Hoàn '].map(t => text.includes(t)), [false, false, false, false], 'C9 text');
// Ngưỡng khấu trừ 10% ghi theo năm đang tính: 2025 là 2tr, 2026 là 5tr (trước 01/7: 2tr), 2027 là 5tr
const withheldText = (year: number) =>
  run(year, [['shopee', Array(12).fill(6_000_000)]]).recommendations.find(r => r.id === 'withheld')!.description;
eq([2025, 2026, 2027].map(y => [/2\.000\.000/, /5\.000\.000/, /trước 01\/7\/2026: 2 triệu/].map(re => re.test(withheldText(y)))),
  [[true, false, false], [false, true, true], [false, true, false]], 'chữ ngưỡng khấu trừ theo năm');
eq(PLATFORMS.filter(p => p.type === 'domestic').every(p => p.category === 'services'), true, 'C10 affiliate nhóm 2%');
// C11: 2027, 4,8 tỷ được chọn tỷ lệ: (4,8 - 1) x 5% = 190tr - 57tr = 133tr; GTGT hết giảm 240tr
const c11 = run(2027, [['youtube', flat(400e6)]], false, 1.2e9);
eq([c11.method, c11.pitBeforeReduction, c11.pitReduction, c11.pitAmount, c11.vatAmount], ['khoan', 190e6, 57e6, 133e6, 240e6], 'C11 2027 tỷ lệ');
eq(c11.quarters.reduce((s, q) => s + q.tax, 0), c11.totalTaxDue, 'C11 tổng quý');
// C12: 2027, 12 tỷ > 10 tỷ: (12 - 3) x 17% = 1.530tr, không giảm kể cả quý lũy kế còn dưới 10 tỷ
// Quý: lũy kế 3 tỷ -> GTGT 150tr + 2,25 tỷ x 17% = 532,5tr
const c12 = run(2027, [['youtube', flat(1e9)]], false, 3e9);
eq([c12.method, c12.pitAmount, c12.pitReduction, c12.vatAmount], ['income', 1530e6, 0, 600e6], 'C12 trên 10 tỷ');
eq(c12.quarters.map(q => q.tax), [532.5e6, 532.5e6, 532.5e6, 532.5e6], 'C12 quý không giảm');
eq(c12.recommendations.find(r => r.id === 'income-method')?.title.includes('10 tỷ'), true, 'C12 câu chữ 10 tỷ');
// C13: 2028 hết giảm
eq(run(2028, [['youtube', flat(125e6)]]).pitAmount, 25e6, 'C13 2028');

// Phương pháp thu nhập: không quý nào âm vì làm tròn, tổng bốn quý bằng cả năm
let seed = 7;
const rnd = (max: number) => (seed = (seed * 48271) % 2147483647) % max;
let forced = 0;
for (let i = 0; i < 3000; i++) {
  const months = Array.from({ length: 12 }, (_, m) => (rnd(3) && m < 9 ? rnd(3_000_000_000) : 0));
  const r = run(2027, [['youtube', months], ['shopee', months.map((x) => Math.floor(x / 3))]], true, rnd(6_000_000_000));
  if (r.method === 'income') forced++;
  assert.ok(r.quarters.every((q) => q.tax >= 0), `quý âm ở ca ${i}: ${r.quarters.map((q) => q.tax)}`);
  assert.equal(r.quarters.reduce((s, q) => s + q.tax, 0), r.totalTaxDue, `tổng quý ca ${i}`);
}
eq(forced > 500, true, `income method is actually exercised: ${forced}`);
n++;

console.log(`BUS contentCreator OK: ${n} assertions`);
