// Mốc 2027: lương tối thiểu vùng, trần BHTN, quỹ TNLĐ-BNN, lịch nghỉ. Mọi phép tính ghim ngày tường minh.
import assert from 'node:assert/strict';
import {
  getRegionalMinimumWages,
  getMaxUnemploymentInsuranceSalary,
  getInsuranceDetailed,
  getEmployerInsuranceRates,
  calculateEmployerInsurance,
  getFullEmployerCostResult,
  calculateNewTax,
  DEFAULT_INSURANCE_OPTIONS,
  RegionType,
} from '@/lib/taxCalculator';
import { netChangeFrom2027 } from '@/components/RegionComparison';
import { toWorkingDay, annualDeadline } from '@/lib/taxDeadlines';

let n = 0;
const eq = (a: unknown, b: unknown, msg: string) => { assert.deepEqual(a, b, msg); n++; };
const near = (a: number, b: number, msg: string) => { assert.ok(Math.abs(a - b) < 1e-6, `${msg}: ${a} vs ${b}`); n++; };
const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);
const opts = DEFAULT_INSURANCE_OPTIONS;
const REGIONS: RegionType[] = [1, 2, 3, 4];

const end2026 = d(2026, 12, 31);
const jan2027 = d(2027, 1, 1);

// Lương tối thiểu vùng và trần BHTN ở biên năm
eq(REGIONS.map((r) => getRegionalMinimumWages(end2026)[r].wage), [5_310_000, 4_730_000, 4_140_000, 3_700_000], 'LTTV 31/12/2026');
eq(REGIONS.map((r) => getRegionalMinimumWages(jan2027)[r].wage), [5_700_000, 5_080_000, 4_450_000, 4_040_000], 'LTTV 01/01/2027');
eq(REGIONS.map((r) => getMaxUnemploymentInsuranceSalary(end2026)[r]), [106_200_000, 94_600_000, 82_800_000, 74_000_000], 'trần BHTN 31/12/2026');
eq(REGIONS.map((r) => getMaxUnemploymentInsuranceSalary(jan2027)[r]), [114_000_000, 101_600_000, 89_000_000, 80_800_000], 'trần BHTN 01/01/2027');

// Người lao động
near(getInsuranceDetailed(120_000_000, 1, opts, end2026).total, 5_869_000, 'NLĐ 120tr 12/2026');
near(getInsuranceDetailed(120_000_000, 1, opts, jan2027).total, 5_947_000, 'NLĐ 120tr 01/2027');
near(
  getInsuranceDetailed(30_000_000, 1, opts, end2026).total,
  getInsuranceDetailed(30_000_000, 1, opts, jan2027).total,
  'NLĐ 30tr: hai kỳ bằng nhau'
);

// Công ty, lương 60tr vùng I (không kinh phí công đoàn), gồm hai biên của mức 17,3%
for (const [date, total] of [
  [jan2027, 10_973_000],
  [d(2027, 1, 31), 10_973_000],
  [d(2027, 2, 1), 10_871_800],
  [d(2027, 12, 31), 10_871_800],
  [d(2028, 1, 1), 10_973_000],
] as const) {
  near(calculateEmployerInsurance(60_000_000, 1, opts, false, date).total, total, `DN 60tr ${date.toLocaleDateString('vi-VN')}`);
}
eq(getEmployerInsuranceRates(d(2027, 2, 1)).socialInsurance, 0.173, 'BHXH DN 17,3%');
eq(getEmployerInsuranceRates(d(2028, 1, 1)).socialInsurance, 0.175, 'BHXH DN 17,5%');
eq(getEmployerInsuranceRates(d(2027, 2, 1)).unionFee, 0.02, 'KPCĐ giữ 2%');

// getFullEmployerCostResult phải truyền ngày xuống mọi phép tính
const full = (calculationDate: Date, useNewLaw = true) =>
  getFullEmployerCostResult({ grossIncome: 120_000_000, dependents: 0, region: 1, insuranceOptions: opts, useNewLaw, calculationDate });
near(full(end2026).employeeInsurance.total, 5_869_000, 'full: BH NLĐ 12/2026');
near(full(jan2027).employeeInsurance.total, 5_947_000, 'full: BH NLĐ 01/2027');
for (const date of [end2026, jan2027]) {
  const tax = calculateNewTax({ grossIncome: 120_000_000, dependents: 0, region: 1, calculationDate: date });
  near(full(date).employeeTax, tax.taxAmount, 'full: thuế theo ngày');
  near(full(date).employeeNetIncome, tax.netIncome, 'full: thực nhận theo ngày');
}
// Chênh BH 78.000đ ở thực nhận, trừ phần thuế: biểu mới TNTT ~98,6tr bậc 30%, biểu cũ ~103tr bậc 35%
near(full(end2026).employeeNetIncome - full(jan2027).employeeNetIncome, 78_000 * 0.7, 'full: biểu mới');
near(full(end2026, false).employeeNetIncome - full(jan2027, false).employeeNetIncome, 78_000 * 0.65, 'full: biểu cũ');
// 50,6tr × 20,5% + 1% × 106,2tr | 114tr; từ 02/2027 BHXH 17,3%
near(full(end2026).employerInsurance.total, 11_435_000, 'full: DN 12/2026');
near(full(jan2027).employerInsurance.total, 11_513_000, 'full: DN 01/2027');
near(full(d(2027, 2, 1)).employerInsurance.total, 11_411_800, 'full: DN 02/2027');

// Lịch nghỉ
for (const [from, to] of [
  [d(2026, 11, 24), d(2026, 11, 25)],
  [d(2027, 2, 4), d(2027, 2, 11)],
  [d(2027, 4, 16), d(2027, 4, 19)],
  [d(2027, 4, 30), d(2027, 5, 4)],
  [d(2027, 9, 2), d(2027, 9, 6)],
  [d(2027, 11, 24), d(2027, 11, 25)],
]) {
  eq(toWorkingDay(from), to, `toWorkingDay ${from.toLocaleDateString('vi-VN')}`);
}
eq(annualDeadline(2026, 'individual'), d(2027, 5, 4), 'quyết toán cá nhân 2026');
eq(annualDeadline(2026, 'org'), d(2027, 3, 31), 'quyết toán tổ chức 2026');

// Tab so sánh vùng: thực nhận đổi từ 01/01/2027. Vùng I, GROSS 120tr, không NPT:
// BHTN 1% × (114tr − 106,2tr) = +78.000; thu nhập tính thuế giảm 78.000 ở bậc 30% → thuế −23.400; NET −54.600
const salary = { grossIncome: 120_000_000, dependents: 0, insuranceOptions: opts, region: 1 as RegionType };
near(netChangeFrom2027(salary, d(2026, 12, 25)), -54_600, 'NET vùng I 120tr');
near(netChangeFrom2027({ ...salary, grossIncome: 30_000_000 }, d(2026, 12, 25)), 0, 'dưới trần: không đổi');

console.log(`LAW 2027 OK: ${n} assertions`);
