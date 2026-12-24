import assert from 'node:assert/strict';
import { isVATReductionPeriod, calculateVAT, VAT_REDUCTION_DATES, VATInput } from '@/lib/vatCalculator';
const D = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h);
assert.equal(isVATReductionPeriod(D(2023, 12, 31)), false, 'trước 2024');
assert.equal(isVATReductionPeriod(D(2024, 1, 1, 0)), true, 'NQ 110/2023 từ 01/01/2024');
assert.equal(isVATReductionPeriod(D(2025, 3, 15)), true, 'NQ 174/2024 H1-2025');
assert.equal(isVATReductionPeriod(D(2025, 6, 30, 23)), true, 'biên 30/6/2025 buổi tối');
assert.equal(isVATReductionPeriod(D(2026, 9, 30)), true, 'giữa kỳ 30/9/2026');
assert.equal(isVATReductionPeriod(D(2026, 12, 31, 23)), true, 'hết 31/12/2026');
assert.equal(isVATReductionPeriod(D(2027, 1, 1, 0)), false, 'từ 01/01/2027');

// Khối "Từ 01/01/2027" của tab GTGT: cùng số liệu, tính lại tại VAT_REDUCTION_DATES.endExclusive.
// 100tr chưa thuế nhóm 10%, không mua vào: 100tr × 8% = 8tr; × 10% = 10tr
const base: VATInput = { salesRevenue: 100_000_000, purchaseValue: 0, outputRate: 0.1, inputRate: 0.1, method: 'deduction', taxpayerType: 'business' };
const pay = (input: VATInput, date: Date) => calculateVAT({ ...input, calculationDate: date }).vatPayable;
assert.equal(pay(base, D(2026, 12, 24)), 8_000_000, 'khấu trừ 24/12/2026');
assert.equal(pay(base, VAT_REDUCTION_DATES.endExclusive), 10_000_000, 'khấu trừ 01/01/2027');
// Hộ kinh doanh dịch vụ (1,2 tỷ/năm, trên ngưỡng 1 tỷ): 100tr × 5% × 80% = 4tr; × 5% = 5tr
const household: VATInput = { ...base, method: 'direct', taxpayerType: 'household', businessCategory: 'services' };
assert.equal(pay(household, D(2026, 12, 24)), 4_000_000, 'trực tiếp 24/12/2026');
assert.equal(pay(household, VAT_REDUCTION_DATES.endExclusive), 5_000_000, 'trực tiếp 01/01/2027');
console.log('VAT DATES OK');
