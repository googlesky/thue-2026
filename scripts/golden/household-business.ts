import assert from 'node:assert/strict';
import {
  calculateHouseholdBusinessTax, compareTaxMethods, allocateThreshold, getIncomeTaxRate2026,
  formatRate, formatTy, getTaxMethodLabel, getTaxMethodDescription, getPercentageMethodMaxRevenue,
  getBusinessPitReductionRate, HouseholdBusiness, BusinessCategory,
} from '@/lib/householdBusinessTaxCalculator';

let n = 0;
const eq = (a: unknown, b: unknown, msg: string) => { assert.deepEqual(a, b, msg); n++; };
const biz = (id: string, category: BusinessCategory, monthlyRevenue: number, months: number, monthlyExpenses = 0): HouseholdBusiness =>
  ({ id, name: id, category, monthlyRevenue, monthlyExpenses, operatingMonths: months, hasBusinessLicense: true });

function dv11() { return [biz('dv', 'services', 11e9, 1)]; }

// T1: services 5 tỷ, 30% cost, 2026. A household that chose the percentage method at the start of the year keeps it
// (NĐ 68/2026 Điều 4.5.d, CV 9929/CT-QLNT): (5 - 1) tỷ x 2% = 80tr, 30% cut -> 56tr; VAT 5 tỷ x 4% = 200tr
const t1biz = [biz('dv', 'services', 500_000_000, 10, 150_000_000)];
const t1 = calculateHouseholdBusinessTax({ businesses: t1biz, year: 2026, taxMethod: 'khoan' });
eq(t1.summary.taxMethod, 'khoan', 'T1 2026 keeps the chosen percentage method');
eq([t1.summary.totalPITBeforeReduction, t1.summary.totalPITReduction, t1.summary.totalPIT], [80e6, 24e6, 56e6], 'T1 PIT 56tr');
eq(t1.summary.totalVAT, 200_000_000, 'T1 VAT 200tr');
eq(t1.summary.totalNetIncome, 5e9 - 1.5e9 - 256_000_000, 'T1 net');
// T1b: same case, income method chosen: (5 - 1,5) tỷ x 17% = 595tr, 30% cut -> 416,5tr
const t1b = calculateHouseholdBusinessTax({ businesses: t1biz, year: 2026, taxMethod: 'income' });
eq([t1b.summary.taxMethod, t1b.summary.totalPITBeforeReduction, t1b.summary.totalPITReduction, t1b.summary.totalPIT], ['income', 595e6, 178.5e6, 416.5e6], 'T1b income 416,5tr');

// T2: phân phối 1,5 tỷ + dịch vụ 0,6 tỷ (PP tỷ lệ) -> trừ ngưỡng vào dịch vụ (2%) trước: 0,6 tỷ; còn 0,4 tỷ trừ vào phân phối
// PIT = 0 + (1,5 - 0,4) tỷ x 0,5% = 5,5tr, giảm 1,65tr -> 3,85tr; VAT = 1,5 tỷ x 0,8% + 0,6 tỷ x 4% = 12tr + 24tr = 36tr
const t2biz = [biz('pp', 'distribution', 125_000_000, 12), biz('dv', 'services', 50_000_000, 12)];
const t2 = calculateHouseholdBusinessTax({ businesses: t2biz, year: 2026, taxMethod: 'khoan' });
eq(t2.businesses.map(b => b.thresholdDeduction), [400_000_000, 600_000_000], 'T2 phân bổ ngưỡng');
eq(t2.businesses.map(b => b.pitAmount), [3_850_000, 0], 'T2 PIT từng ngành');
eq(t2.summary.totalPIT, 3_850_000, 'T2 PIT 3,85tr');
eq(t2.summary.totalVAT, 36_000_000, 'T2 VAT 36tr');
eq(t2.summary.thresholdUsed, 1_000_000_000, 'T2 dùng đủ 1 tỷ');
eq(t2.summary.taxMethod, 'khoan', 'T2 PP tỷ lệ');

// T3: 2026 above 3 tỷ returns both methods (56tr + 200tr vs 416,5tr + 200tr)
const c1 = compareTaxMethods(t1biz, 2026);
eq([c1.khoanResult?.summary.totalPIT, c1.incomeResult.summary.totalPIT], [56e6, 416.5e6], 'T3 both results');
eq([c1.recommendedMethod, c1.savings], ['khoan', 360_500_000], 'T3 savings');
eq(c1.explanation.includes('Công văn 9929/CT-QLNT') && c1.explanation.includes('phương pháp thu nhập'), true, 'T3 condition stated');
// T3b: 2027 above 10 tỷ (11 tỷ): percentage method is not available
const c1b = compareTaxMethods(dv11(), 2027);
eq([c1b.khoanResult, c1b.recommendedMethod, c1b.savings], [null, 'income', 0], 'T3b forced income');

// T4: so sánh T2 (chi phí 0): thu nhập = 2,1 tỷ x 15% x 70% = 220,5tr + 36tr; tỷ lệ = 3,85tr + 36tr -> chênh 216,65tr
const c2 = compareTaxMethods(t2biz, 2026);
eq(c2.incomeResult.summary.totalPIT, 220_500_000, 'T4 PIT thu nhập 220,5tr');
eq([c2.recommendedMethod, c2.savings], ['khoan', 216_650_000], 'T4 khuyên tỷ lệ, chênh 216,65tr');

// T5: PP thu nhập ở cấp tổng (bù lỗ): A lãi 1,5 tỷ, B lỗ 0,5 tỷ, tổng DT 2,6 tỷ -> 15% x 1 tỷ = 150tr, giảm 30% -> 105tr
// GTGT: 2 tỷ x 4% + 0,6 tỷ x 2,4% = 80tr + 14,4tr
const t5 = calculateHouseholdBusinessTax({
  businesses: [biz('A', 'services', 200_000_000, 10, 50_000_000), biz('B', 'production', 60_000_000, 10, 110_000_000)],
  year: 2026, taxMethod: 'income',
});
eq(t5.summary.totalPIT, 105_000_000, 'T5 bù lỗ 105tr');
eq(t5.businesses[1].pitAmount, 0, 'T5 hoạt động lỗ không có PIT');
eq(t5.summary.totalVAT, 94_400_000, 'T5 VAT 80tr + 14,4tr');

// T6: 900tr -> không thuế, nhắc thông báo doanh thu, không còn câu "không cần đăng ký kinh doanh"
const t6 = calculateHouseholdBusinessTax({ businesses: [biz('x', 'services', 75_000_000, 12)], year: 2026, taxMethod: 'khoan' });
eq(t6.summary.totalTax, 0, 'T6 không thuế');
eq(t6.businesses[0].recommendation.includes('01/TKN-CNKD') && !t6.businesses[0].recommendation.includes('không cần đăng ký'), true, 'T6 text');

// T7: 2025: dịch vụ 200tr -> khoán 2% + 5% trên toàn bộ DT; nội dung số 2025 thuộc dịch vụ 2%
const t7 = calculateHouseholdBusinessTax({ businesses: [biz('a', 'services', 100_000_000, 1), biz('b', 'digital_content', 100_000_000, 1)], year: 2025, taxMethod: 'income' });
eq([t7.summary.totalPIT, t7.summary.totalVAT], [4_000_000, 10_000_000], 'T7 năm 2025');

// T8: nội dung số 1,5 tỷ -> (1,5 - 1) tỷ x 5% x 70% = 17,5tr; VAT 1,5 tỷ x 4% = 60tr
const t8 = calculateHouseholdBusinessTax({ businesses: [biz('yt', 'digital_content', 125_000_000, 12)], year: 2026, taxMethod: 'khoan' });
eq([t8.summary.totalPIT, t8.summary.totalVAT], [17_500_000, 60_000_000], 'T8 nội dung số');

// T9: cho thuê xe 2 tỷ -> (2 - 1) tỷ x 5% x 70% = 35tr; VAT 2 tỷ x 4% = 80tr
const t9 = calculateHouseholdBusinessTax({ businesses: [biz('xe', 'rental_agency', 200_000_000, 10)], year: 2026, taxMethod: 'khoan' });
eq([t9.summary.totalPIT, t9.summary.totalVAT], [35_000_000, 80_000_000], 'T9 cho thuê tài sản');

// T10-T14: helpers + biên
eq([formatRate(0.17), formatRate(0.005), formatRate(0.015), formatTy(1e9), formatTy(3e9)], ['17%', '0,5%', '1,5%', '1 tỷ', '3 tỷ'], 'T10 format');
eq(getTaxMethodLabel('khoan', 2026).includes('khoán'), false, 'T10 nhãn 2026 không còn "khoán"');
eq([getTaxMethodLabel('khoan', 2026), getTaxMethodLabel('khoan', 2027)], ['Tỷ lệ % trên doanh thu', 'Tỷ lệ % trên doanh thu'], 'T10 label without a revenue range');
eq([getTaxMethodDescription('income', 2026).includes('trên 3 tỷ'), getTaxMethodDescription('income', 2027).includes('trên 10 tỷ'), getTaxMethodDescription('khoan', 2027).includes('đến 10 tỷ')], [true, true, true], 'T10 mô tả theo năm');
eq(allocateThreshold([{ revenue: 3e8, rate: 0.005 }, { revenue: 5e8, rate: 0.05 }, { revenue: 4e8, rate: 0.02 }], 1e9), [1e8, 5e8, 4e8], 'T11 thứ tự thuế suất giảm dần');
eq([getIncomeTaxRate2026(1e9), getIncomeTaxRate2026(3e9), getIncomeTaxRate2026(50e9), getIncomeTaxRate2026(60e9)], [0, 0.15, 0.17, 0.2], 'T12 bậc PP thu nhập');
// T13: đúng 3 tỷ: (3 − 1) tỷ x 2% = 40tr, giảm 30% 12tr -> 28tr
const t13 = calculateHouseholdBusinessTax({ businesses: [biz('dv', 'services', 250_000_000, 12)], year: 2026, taxMethod: 'khoan' });
eq([t13.summary.taxMethod, t13.summary.totalPIT], ['khoan', 28_000_000], 'T13 đúng 3 tỷ vẫn được chọn tỷ lệ');
const t14 = calculateHouseholdBusinessTax({ businesses: [biz('dv', 'services', 1e9, 1)], year: 2026, taxMethod: 'khoan' });
eq(t14.summary.totalTax, 0, 'T14 đúng 1 tỷ không thuế');
// T15: số tháng = 0 (ô đang xóa) không gây NaN
const t15 = calculateHouseholdBusinessTax({ businesses: [biz('dv', 'services', 1e8, 0)], year: 2026, taxMethod: 'income' });
eq([t15.summary.totalTax, t15.summary.totalNetIncome], [0, 0], 'T15 0 tháng');

// ===== 2027, 2028: giảm 30% (NĐ 398/2026), ngưỡng 10 tỷ (Luật 33/2026) =====
const run = (businesses: HouseholdBusiness[], year: 2025 | 2026 | 2027 | 2028, taxMethod: 'khoan' | 'income' = 'khoan') =>
  calculateHouseholdBusinessTax({ businesses, year, taxMethod }).summary;
const nums = (s: ReturnType<typeof run>) => [s.taxMethod, s.totalPITBeforeReduction, s.totalPITReduction, s.totalPIT, s.totalVAT];
const dv = (revenue: number, expenses = 0) => [biz('dv', 'services', revenue, 1, expenses)];

eq([getPercentageMethodMaxRevenue(2026), getPercentageMethodMaxRevenue(2027), getPercentageMethodMaxRevenue(2028)], [3e9, 10e9, 10e9], 'mức chọn tỷ lệ');
eq([2025, 2026, 2027, 2028].map((y) => getBusinessPitReductionRate(y, 1e10)), [0, 0.3, 0.3, 0], 'giảm 30% theo năm, đúng 10 tỷ vẫn giảm');
eq(getBusinessPitReductionRate(2027, 1e10 + 1), 0, 'trên 10 tỷ mất giảm');

// 5 tỷ, chi phí 1,5 tỷ. 2027 tỷ lệ: (5-1) tỷ x 2% = 80tr - 24tr = 56tr; GTGT hết giảm: 250tr
eq(nums(run(dv(5e9, 1.5e9), 2027)), ['khoan', 80e6, 24e6, 56e6, 250e6], '5 tỷ 2027 tỷ lệ');
eq(nums(run(dv(5e9, 1.5e9), 2027, 'income')), ['income', 595e6, 178.5e6, 416.5e6, 250e6], '5 tỷ 2027 thu nhập');
eq(nums(run(dv(5e9, 1.5e9), 2028)), ['khoan', 80e6, 0, 80e6, 250e6], '5 tỷ 2028 hết giảm');
// Đúng 10 tỷ: (10-1) tỷ x 2% = 180tr - 54tr
eq(nums(run(dv(10e9), 2027)), ['khoan', 180e6, 54e6, 126e6, 500e6], 'đúng 10 tỷ');
// 10 tỷ + 1.000đ: thu nhập 17%: 1.700.000.170đ, không giảm; GTGT 500.000.050đ
eq(nums(run(dv(10e9 + 1000), 2027)), ['income', 1_700_000_170, 0, 1_700_000_170, 500_000_050], 'trên 10 tỷ');
// 12 tỷ, chi phí 4 tỷ: 8 tỷ x 17% = 1.360tr, giảm 0 (2026 GTGT 4%, 2027 5%)
// 2026: chosen method still applies at 12 tỷ, and there is no 30% cut above 10 tỷ: (12 - 1) tỷ x 2% = 220tr
eq(nums(run(dv(12e9, 4e9), 2026)), ['khoan', 220e6, 0, 220e6, 480e6], '12 tỷ 2026 percentage');
eq(nums(run(dv(12e9, 4e9), 2026, 'income')), ['income', 1360e6, 0, 1360e6, 480e6], '12 tỷ 2026 income');
// 2027, 11 tỷ, percentage chosen: forced to income, no cost entered: 11 tỷ x 17% = 1.870tr, VAT 550tr
eq(nums(run(dv11(), 2027)), ['income', 1870e6, 0, 1870e6, 550e6], '11 tỷ 2027 forced');
eq(nums(run(dv(12e9, 4e9), 2027)), ['income', 1360e6, 0, 1360e6, 600e6], '12 tỷ 2027');
// Mốc 3 tỷ của biểu thuế suất không đổi ở 2027
const rateAt = (revenue: number) => calculateHouseholdBusinessTax({ businesses: dv(revenue), year: 2027, taxMethod: 'income' }).businesses[0].taxRate;
eq([rateAt(3e9), rateAt(3e9 + 1)], [15, 17], 'bậc 3 tỷ 2027');

// GTGT "other" 2 tỷ 2026: mặc định không giảm 2% = 40tr; chọn giảm: 1,6% = 32tr
const other = biz('k', 'other', 2e9, 1);
eq(run([other], 2026).totalVAT, 40e6, 'other không giảm');
eq(run([{ ...other, vatReduced: true }], 2026).totalVAT, 32e6, 'other chọn giảm');
eq(run([{ ...biz('pp', 'distribution', 2e9, 1), vatReduced: false }], 2026).totalVAT, 20e6, 'tắt giảm');
// vatRate sau giảm không dính lỗi số thực, đủ 6 nhóm
const cats: BusinessCategory[] = ['distribution', 'services', 'rental_agency', 'production', 'digital_content', 'other'];
const vatRates = (year: 2025 | 2026 | 2027) =>
  calculateHouseholdBusinessTax({ businesses: cats.map((c) => biz(c, c, 1e9, 1)), year, taxMethod: 'khoan' }).businesses.map((b) => b.vatRate);
eq(vatRates(2026), [0.8, 4, 4, 2.4, 4, 2], 'GTGT 2026');
eq(vatRates(2027), [1, 5, 5, 3, 5, 2], 'GTGT 2027');
eq(vatRates(2025), [1, 5, 5, 3, 5, 2], 'GTGT 2025 giữ nguyên');

// Suất ăn trường học 2 tỷ + sản xuất khác 2 tỷ
const meals = [{ ...biz('an', 'production', 2e9, 1), mealExempt: true }, biz('sx', 'production', 2e9, 1)];
// 2027: dòng miễn 0; dòng kia (2-1) tỷ x 1,5% = 15tr - 4,5tr = 10,5tr; GTGT 4 tỷ x 3% = 120tr
const m27 = calculateHouseholdBusinessTax({ businesses: meals, year: 2027, taxMethod: 'khoan' });
eq(m27.businesses.map((b) => [b.thresholdDeduction, b.taxableIncome, b.pitBeforeReduction, b.pitAmount]), [[0, 0, 0, 0], [1e9, 1e9, 15e6, 10.5e6]], 'suất ăn miễn 2027');
eq(m27.summary.totalVAT, 120e6, 'suất ăn vẫn chịu GTGT');
// 2027 thu nhập: chỉ dòng kia: 2 tỷ x 17% (tổng DT 4 tỷ) = 340tr - 102tr = 238tr
eq(run(meals, 2027, 'income').totalPIT, 238e6, 'suất ăn miễn, phương pháp thu nhập');
// Lỗ của dòng miễn không bù cho dòng chịu thuế
eq(run([{ ...meals[0], monthlyExpenses: 3e9 }, meals[1]], 2027, 'income').totalPIT, 238e6, 'lỗ suất ăn không bù');
// 2026 has no meal exemption. Percentage kept at 4 tỷ: (2-1) tỷ x 1,5% x 70% and 2 tỷ x 1,5% x 70%
const meals26 = (method: 'khoan' | 'income') => calculateHouseholdBusinessTax({ businesses: meals, year: 2026, taxMethod: method }).businesses.map((b) => b.pitAmount);
eq(meals26('khoan'), [10.5e6, 21e6], '2026 has no meal exemption, percentage');
// Income method 17%: each line 340tr - 102tr
eq(meals26('income'), [238e6, 238e6], '2026 has no meal exemption, income');
eq(compareTaxMethods(dv(5e9, 1.5e9), 2027).khoanResult?.summary.totalPIT, 56e6, '2027 so sánh được ở 5 tỷ');

console.log(`BUS household OK: ${n} assertions`);
