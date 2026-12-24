// Thuế TNDN (Luật 67/2025, 33/2026; NĐ 320/2025, 398/2026). Mọi phép tính ghim năm tường minh.
import assert from 'node:assert/strict';
import { calculateCorporateTax, compareCorporateMethods, CorporateTaxInput } from '@/lib/corporateTaxCalculator';

let n = 0;
const eq = (a: unknown, b: unknown, msg: string) => { assert.deepEqual(a, b, msg); n++; };
const input = (year: number, revenue: number, extra: Partial<CorporateTaxInput> = {}) => ({
  year, revenue, expenses: revenue * 0.8, category: 'services' as const, method: 'income' as const, ...extra,
});
const run = (year: number, revenue: number, extra: Partial<CorporateTaxInput> = {}) =>
  calculateCorporateTax(input(year, revenue, extra));

eq(run(2026, 1e9).tax, 0, 'DT 1 tỷ miễn');
const a = run(2026, 2e9);
eq([a.rate, a.taxBeforeReduction, a.reduction, a.tax], [0.15, 60e6, 18e6, 42e6], 'DT 2 tỷ 2026');
eq([run(2026, 5e9).taxBeforeReduction, run(2026, 5e9).tax], [170e6, 119e6], 'DT 5 tỷ 2026');
eq(run(2027, 5e9).tax, 119e6, '2027 thu nhập');
eq(run(2027, 5e9, { method: 'percentage' }).tax, 52_500_000, '2027 tỷ lệ');
eq(compareCorporateMethods(input(2027, 5e9)).best, 'percentage', '2027 tỷ lệ tốt hơn');
eq([run(2028, 5e9).tax, run(2028, 5e9, { method: 'percentage' }).tax], [170e6, 75e6], '2028');
eq([run(2027, 10e9).taxBeforeReduction, run(2027, 10e9).tax], [340e6, 238e6], 'DT 10 tỷ 2027');

const over = run(2027, 10e9 + 1, { method: 'percentage' });
eq([over.reduction, over.percentageAllowed, over.method], [0, false, 'income'], 'DT trên 10 tỷ 1 đồng');
eq(compareCorporateMethods(input(2027, 10e9 + 1)).percentage, null, 'so sánh: không được tỷ lệ');
eq([run(2027, 60e9).rate, run(2027, 60e9).tax], [0.2, 2.4e9], 'DT 60 tỷ');

eq(run(2026, 2e9, { method: 'percentage' }).method, 'income', '2026 xác định được chi phí');
eq(run(2026, 2e9, { method: 'percentage', costsUndetermined: true }).tax, 21e6, '2026 tỷ lệ: 30tr giảm 30%');
eq(run(2026, 3e9 + 1, { method: 'percentage', costsUndetermined: true }).method, 'income', '2026 trên 3 tỷ');
eq(run(2027, 5e9, { priorRevenue: 2e9 }).rate, 0.15, 'thuế suất theo năm trước');
eq(run(2027, 5e9, { priorRevenue: 12e9 }).percentageAllowed, false, 'phương pháp theo năm trước');
eq([run(2027, 2e9, { link: 'over50b' }).rate, run(2027, 2e9, { link: 'over1b' }).rate], [0.2, 0.15], 'liên kết: trên 50 tỷ mất 15%, 17%');
// Miễn 1 tỷ xét kỳ trước liền kề, không áp dụng khi liên kết với doanh nghiệp trên 1 tỷ (NĐ 141/2026)
eq(run(2026, 5e9, { expenses: 4e9, priorRevenue: 0.8e9 }).tax, 0, 'kỳ trước 0,8 tỷ, năm nay 5 tỷ: miễn');
const shrink = { expenses: 0.4e9, priorRevenue: 5e9 };
eq(run(2026, 0.9e9, shrink).tax, 59_500_000, 'kỳ trước 5 tỷ, năm nay 0,9 tỷ: 500tr × 17% × 70%');
eq(run(2027, 0.9e9, { ...shrink, method: 'percentage' }).tax, 9_450_000, '900tr × 1,5% × 70%');
eq(run(2026, 0.9e9, { expenses: 0.4e9, link: 'over50b' }).tax, 70_000_000, 'liên kết trên 50 tỷ: 500tr × 20% × 70%');
eq(run(2026, 0.9e9, { expenses: 0.4e9, link: 'over1b' }).tax, 52_500_000, 'liên kết trên 1 tỷ: 500tr × 15% × 70%');
eq(run(2026, 0.9e9, { expenses: 0.4e9 }).tax, 0, 'doanh nghiệp mới dưới 1 tỷ: miễn');
eq(run(2027, 5e9, { smeExemption: true }).tax, 0, 'miễn 3 năm');
const loss = run(2027, 5e9, { expenses: 6e9 });
eq([loss.tax, loss.netProfit], [0, -1e9], 'lỗ');
eq([run(2027, NaN).tax, run(2027, -1).tax], [0, 0], 'doanh thu xấu');
eq(run(2027, 5e9, { expenses: NaN }).taxBase, 5e9, 'chi phí NaN');

// 2026 không xác định được chi phí: chỉ còn tỷ lệ %, dù chi phí nhập cao làm thuế theo thu nhập bằng 0
const noCost = compareCorporateMethods(input(2026, 2.5e9, { expenses: 4e9, costsUndetermined: true }));
eq([noCost.best, noCost.incomeApplies, noCost.percentage!.tax], ['percentage', false, 26_250_000], '2,5 tỷ × 1,5% × 70%');
eq(compareCorporateMethods(input(2026, 3.5e9, { costsUndetermined: true })).incomeApplies, true, '2026 trên 3 tỷ: phải theo thu nhập');
eq(compareCorporateMethods(input(2027, 5e9, { expenses: 5e9 })).best, 'income', '2027 tự chọn: lỗ thì theo thu nhập');
// Cùng tình huống qua ba kỳ: không có chi phí thì kỳ nào cũng theo tỷ lệ %, không ra 0 đ ở 2027
eq([2026, 2027, 2028].map((y) => {
  const c = compareCorporateMethods(input(y, 2.5e9, { expenses: 4e9, costsUndetermined: true }));
  return c[c.best]!.tax;
}), [26_250_000, 26_250_000, 37_500_000], 'ba kỳ không xác định được chi phí');
eq(compareCorporateMethods(input(2027, 11e9, { costsUndetermined: true })).incomeApplies, true, '2027 trên 10 tỷ: phải theo thu nhập');
// Doanh thu kỳ trước để trống (0): lấy năm nay, không rơi vào bậc 15%
eq([0, undefined, NaN].map((priorRevenue) => run(2028, 60e9, { expenses: 50e9, priorRevenue }).tax), [2e9, 2e9, 2e9], 'kỳ trước trống: 20%');
eq(run(2028, 60e9, { priorRevenue: 0, method: 'percentage' }).percentageAllowed, false, 'kỳ trước trống: không được tỷ lệ');

console.log(`corporate-tax: ${n} ca đạt`);
