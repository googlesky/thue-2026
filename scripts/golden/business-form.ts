import assert from 'node:assert/strict';
import { compareBusinessForms, getOwnerSocialInsuranceAnnual, BUSINESS_CATEGORIES, formatPercent } from '@/lib/businessFormComparisonCalculator';
import { calculateFreelancerTax, getSelfHealthInsuranceAnnual } from '@/lib/freelancerCalculator';

let n = 0;
const eq = (a: unknown, b: unknown, msg: string) => { assert.deepEqual(a, b, msg); n++; };
const near = (a: number, b: number, msg: string) => { assert.ok(Math.abs(a - b) < 1e-6, `${msg}: ${a} vs ${b}`); n++; };
const D = (y: number, m: number, d: number) => new Date(y, m - 1, d);
const base = { expenseRatio: 0.3, businessCategory: 'services' as const, region: 1 as const, dependents: 0, hasSelfInsurance: false, year: 2026 };

// Freelancer 600tr/năm, 0 NPT, không BH: 50tr/tháng - 15,5tr = 34,5tr -> 0,5 + 2 + 0,9 = 3,4tr/tháng = 40,8tr/năm
// Tạm khấu trừ 10% = 60tr (mỗi lần 50tr >= 5tr) -> quyết toán được hoàn 19,2tr
eq(calculateFreelancerTax(600e6, 0, { date: D(2026, 9, 29) }), { withheld: 60_000_000, finalTax: 40_800_000, settlement: -19_200_000 }, 'FL 600tr');
eq(calculateFreelancerTax(48e6, 0, { date: D(2026, 9, 29) }), { withheld: 0, finalTax: 0, settlement: 0 }, 'FL 4tr/lần < 5tr: không khấu trừ');
eq(calculateFreelancerTax(48e6, 0, { date: D(2026, 6, 30) }).withheld, 4_800_000, 'FL trước 01/7/2026 ngưỡng 2tr');
eq(getSelfHealthInsuranceAnnual(D(2026, 9, 29)), 1_366_200, 'BHYT tự mua 4,5% x 2,53tr x 12');

// A: 600tr, chi phí 30%, dịch vụ, vùng 1 (hôm nay 29/9/2026)
const a = compareBusinessForms({ annualRevenue: 600e6, ...base });
eq([a.freelancer.expenses, a.freelancer.finalTax, a.freelancer.withholdingTax, a.freelancer.settlement], [180e6, 40_800_000, 60_000_000, -19_200_000], 'A freelancer');
eq(a.freelancer.netIncome, 600e6 - 180e6 - 40_800_000, 'A freelancer net trừ chi phí');
near(a.freelancer.effectiveTaxRate, 0.068, 'A freelancer thuế suất thực tế');
eq([a.householdBusiness.isExempt, a.householdBusiness.totalTax, a.householdBusiness.netIncome], [true, 0, 420e6], 'A hộ KD <= 1 tỷ');
// NV kỳ 2026, cộng 12 tháng: T1–T6 trần 46,8tr -> 46,8 x 9,5% + 50 x 1% = 4,946tr; T7–T12 5,25tr => 61,176tr
// TNTT năm = 600 - 61,176 - 186 = 352,824tr (29,402tr/tháng) -> 0,5 + 1,9402 = 2,4402tr/tháng
eq([a.employee.insuranceEmployee, a.employee.taxAmount, a.employee.netIncome], [61_176_000, 29_282_400, 509_541_600], 'A nhân viên');
// Công ty: T1–T6 46,8 x 20,5% + 0,5 = 10,094tr; T7–T12 50 x 20,5% + 0,5 = 10,75tr
eq(a.employee.insuranceEmployer, 125_064_000, 'A BH công ty 12 tháng');
eq(a.recommendation, 'employee', 'A khuyến nghị');

// B: BHTN phía công ty dùng trần 20 x lương tối thiểu vùng: 150tr/tháng vùng 4
// (BHXH + BHYT 3%) x trần 20 lần lương cơ sở + BHTN 1% x trần vùng IV
const b = compareBusinessForms({ annualRevenue: 1.8e9, ...base, region: 4 });
// T1–T6: 46,8 x 20,5% + 74 x 1% = 10,334tr; T7–T12: 50,6 x 20,5% + 0,74 = 11,113tr
eq(b.employee.insuranceEmployer, 128_682_000, 'B BH công ty đúng trần BHTN');

// C: hộ KD 2 tỷ dịch vụ (2026, giảm 30%; GTGT 4%): tỷ lệ (2-1) tỷ x 2% x 70% = 14tr < thu nhập (2-0,6) x 15% x 70% = 147tr -> chọn tỷ lệ
const c = compareBusinessForms({ annualRevenue: 2e9, ...base });
eq([c.householdBusiness.method, c.householdBusiness.pitTax, c.householdBusiness.vatTax], ['khoan', 14_000_000, 80_000_000], 'C tỷ lệ có lợi');
const c2 = compareBusinessForms({ annualRevenue: 2e9, ...base, expenseRatio: 0.95 });
eq([c2.householdBusiness.method, c2.householdBusiness.pitTax], ['income', 10_500_000], 'C2 chi phí 95% -> thu nhập (2-1,9) x 15% x 70% = 10,5tr');

// D: > 3 tỷ bắt buộc thu nhập: 5 tỷ, CP 30% -> 3,5 tỷ x 17% x 70% = 416,5tr; GTGT 4% = 200tr
const d = compareBusinessForms({ annualRevenue: 5e9, ...base });
eq([d.householdBusiness.method, d.householdBusiness.pitTax, d.householdBusiness.vatTax], ['income', 416_500_000, 200_000_000], 'D > 3 tỷ');

// E: DT = 0 không NaN
const e = compareBusinessForms({ annualRevenue: 0, ...base });
eq([e.employee.effectiveTaxRate, e.freelancer.effectiveTaxRate, e.householdBusiness.effectiveTaxRate], [0, 0, 0], 'E không NaN');

// F: BHYT tự mua được trừ khi quyết toán freelancer: TNTT 34,5tr - 113.850 -> 2,5tr + 20% x 4.386.150 = 3.377.230/tháng
const f = compareBusinessForms({ annualRevenue: 600e6, ...base, hasSelfInsurance: true });
eq([f.freelancer.finalTax, f.freelancer.netIncome], [40_526_760, 600e6 - 180e6 - 40_526_760 - 1_366_200], 'F BHYT');
eq(f.householdBusiness.netIncome, 420e6 - 1_366_200, 'F hộ KD trừ BHYT');

// I: owner's compulsory social insurance, 25% of the reference salary, only above 1 billion:
// 2026 = 6 x 585,000 + 6 x 632,500 = 7,305,000; 2027 = 12 x 632,500 = 7,590,000
eq([getOwnerSocialInsuranceAnnual(2026), getOwnerSocialInsuranceAnnual(2027)], [7_305_000, 7_590_000], 'I owner insurance');
eq([a.householdBusiness.compulsoryInsurance, c.householdBusiness.compulsoryInsurance], [0, 7_305_000], 'I only above the threshold');
eq(c.householdBusiness.netIncome, 2e9 - 600e6 - 94e6 - 7_305_000, 'I household net');
// Services, 1.2 billion, 15% expenses: the insurance flips the answer from household to employee
const i = compareBusinessForms({ annualRevenue: 1.2e9, ...base, expenseRatio: 0.15 });
eq(i.recommendation, 'employee', 'I verdict flips');

eq(BUSINESS_CATEGORIES.length, 6, 'dropdown đủ 6 nhóm');
eq(formatPercent(0.105), '10,5%', 'định dạng %');
// G: 2027 được chọn tỷ lệ ở 5 tỷ: (5-1) x 2% x 70% = 56tr; GTGT 250tr. 2028: 80tr
const g = compareBusinessForms({ annualRevenue: 5e9, ...base, year: 2027 });
eq([g.householdBusiness.method, g.householdBusiness.pitTax, g.householdBusiness.vatTax, g.householdBusiness.year], ['khoan', 56e6, 250e6, 2027], 'G 2027');
eq(compareBusinessForms({ annualRevenue: 5e9, ...base, year: 2028 }).householdBusiness.pitTax, 80e6, 'G 2028');
eq(compareBusinessForms({ annualRevenue: 2e9, ...base, year: undefined }).householdBusiness.year, Math.max(2026, new Date().getFullYear()), 'G năm mặc định');

// H: 720tr/năm vùng I, công ty đóng đủ 12 tháng. 2027: T1 TNLĐ 0,5% = 10,973tr; T2–T12 0,3% = 10,8718tr. 2028: 12 x 10,973tr
const h = (year: number) => compareBusinessForms({ annualRevenue: 720e6, ...base, year }).employee.insuranceEmployer;
eq(h(2027), 130_562_800, 'H BH công ty 2027');
eq(h(2028), 131_676_000, 'H BH công ty 2028');

console.log(`BUS businessForm OK: ${n} assertions`);
