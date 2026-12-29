import { getBusinessPitReductionRate } from './householdBusinessTaxCalculator';

// ===== DATE-AWARE CONSTANTS =====

// Ngày hiệu lực các quy định
// Dùng local-time construction new Date(Y, M, D) để so sánh nhất quán với
// các ngày được tạo theo local trong app (tránh lệch múi giờ ở biên tháng).
export const EFFECTIVE_DATES = {
  // Lương tối thiểu vùng 2026 (Nghị định 293/2025/NĐ-CP)
  REGIONAL_MINIMUM_WAGE_2026: new Date(2026, 0, 1),
  // Luật thuế TNCN mới - Thu nhập từ tiền lương, tiền công
  // (5 bậc, giảm trừ 15.5M) - áp dụng từ kỳ tính thuế năm 2026
  // Theo điều khoản chuyển tiếp Luật Thuế TNCN sửa đổi 2025
  NEW_TAX_LAW_2026: new Date(2026, 0, 1),
  // Lương cơ sở tăng 2.34M -> 2.53M từ 01/7/2026 (NĐ 161/2026/NĐ-CP)
  // -> trần đóng BHXH, BHYT (20 lần) tăng 46.8M -> 50.6M
  BASE_SALARY_2026: new Date(2026, 6, 1),
  // Ngưỡng chịu thuế theo từng lần phát sinh (trúng thưởng, thừa kế, quà tặng,
  // nhượng quyền...) tăng 10M -> 20M từ 01/7/2026 (Luật Thuế TNCN sửa đổi 2025)
  PER_TRANSACTION_THRESHOLD_2026: new Date(2026, 6, 1),
  // Tiền ăn giữa ca: TT 003/2025/TT-BNV bãi bỏ mức 730.000đ từ 15/6/2025;
  // NĐ 253/2026/NĐ-CP đặt lại mức 1,2tr từ 01/7/2026 (Điều 8.2.g, Điều 69.1.b)
  MEAL_ALLOWANCE_UNCAPPED_2025: new Date(2025, 5, 15),
  MEAL_ALLOWANCE_2026: new Date(2026, 6, 1),
  // Khấu trừ 10% thu nhập vãng lai (không HĐLĐ/HĐLĐ dưới 3 tháng): 2tr -> 5tr/lần
  // từ ngày NĐ 253/2026/NĐ-CP có hiệu lực (Điều 50.2). Khoản đã khấu trừ theo mức cũ
  // trong 6 tháng đầu 2026 được điều chỉnh khi quyết toán (Điều 70.2).
  CASUAL_WITHHOLDING_2026: new Date(2026, 6, 1),
  // Lương tối thiểu vùng 2027 (NĐ 399/2026/NĐ-CP) -> trần đóng BHTN đổi theo
  REGIONAL_MINIMUM_WAGE_2027: new Date(2027, 0, 1),
  // Quỹ TNLĐ-BNN phía công ty giảm 0,5% -> 0,3% từ 01/02/2027 (NĐ 424/2026/NĐ-CP)
  OCCUPATIONAL_FUND_REDUCED_2027: new Date(2027, 1, 1),
  // ... và trở lại 0,5% từ 01/01/2028 (NĐ 424/2026/NĐ-CP)
  OCCUPATIONAL_FUND_RESTORED_2028: new Date(2028, 0, 1),
};

// Ngưỡng chịu thuế theo từng lần phát sinh (Điều 23 Luật Thuế TNCN)
export const PER_TRANSACTION_THRESHOLD = 10_000_000; // đến 30/6/2026
export const PER_TRANSACTION_THRESHOLD_2026 = 20_000_000; // từ 01/7/2026

// Lấy ngưỡng chịu thuế theo từng lần phát sinh theo ngày
export function getPerTransactionThreshold(date: Date = new Date()): number {
  return date >= EFFECTIVE_DATES.PER_TRANSACTION_THRESHOLD_2026
    ? PER_TRANSACTION_THRESHOLD_2026
    : PER_TRANSACTION_THRESHOLD;
}

// Tiền ăn giữa ca bằng tiền: phần không tính vào thu nhập chịu thuế (VNĐ/tháng).
// Công ty tự nấu, mua suất ăn, phát phiếu ăn thì không tính (NĐ 253/2026 Điều 8.2.g).
export const MEAL_ALLOWANCE_LIMIT_2025 = 730_000; // đến 14/6/2025
export const MEAL_ALLOWANCE_LIMIT_2026 = 1_200_000; // từ 01/7/2026

export function getMealAllowanceLimit(date: Date = new Date()): number {
  if (date >= EFFECTIVE_DATES.MEAL_ALLOWANCE_2026) return MEAL_ALLOWANCE_LIMIT_2026;
  // 15/6/2025 – 30/6/2026: không có mức trần cố định (theo HĐLĐ/quy chế công ty)
  if (date >= EFFECTIVE_DATES.MEAL_ALLOWANCE_UNCAPPED_2025) return Infinity;
  return MEAL_ALLOWANCE_LIMIT_2025;
}

// Hưu trí bổ sung + hưu trí tự nguyện + bảo hiểm nhân thọ: TỔNG mức được trừ/tháng,
// gồm cả phần công ty đóng và người lao động tự đóng.
// Từ kỳ tính thuế 2026: 3tr (NĐ 253/2026 Điều 46.2.a, Điều 69.1.a); trước đó 1tr.
export const VOLUNTARY_PENSION_CAP = 1_000_000;
export const VOLUNTARY_PENSION_CAP_2026 = 3_000_000;

export function getVoluntaryPensionCap(date: Date = new Date()): number {
  return date >= EFFECTIVE_DATES.NEW_TAX_LAW_2026
    ? VOLUNTARY_PENSION_CAP_2026
    : VOLUNTARY_PENSION_CAP;
}

// Ngưỡng khấu trừ 10% thu nhập vãng lai (VNĐ/lần chi trả)
export const CASUAL_WITHHOLDING_THRESHOLD = 2_000_000; // đến 30/6/2026
export const CASUAL_WITHHOLDING_THRESHOLD_2026 = 5_000_000; // từ 01/7/2026
export const CASUAL_WITHHOLDING_RATE = 0.10;

export function getCasualWithholdingThreshold(date: Date = new Date()): number {
  return date >= EFFECTIVE_DATES.CASUAL_WITHHOLDING_2026
    ? CASUAL_WITHHOLDING_THRESHOLD_2026
    : CASUAL_WITHHOLDING_THRESHOLD;
}

// Không phải quyết toán phần thu nhập vãng lai đã khấu trừ 10% nếu bình quân tháng
// không quá mức này (NĐ 253/2026 Điều 51.1.b, kỳ tính thuế 2026; trước: 10tr)
export const CASUAL_INCOME_NO_SETTLEMENT_LIMIT = 15_000_000;

// Giảm trừ chi y tế, giáo dục - đào tạo của NNT và người phụ thuộc (VNĐ/năm), chỉ khi tự quyết toán
// (NĐ 253/2026 Điều 49.2, 51.3; kỳ tính thuế 2026)
export const MEDICAL_DEDUCTION_CAP = 23_000_000;
export const EDUCATION_DEDUCTION_CAP = 24_000_000;

// Người phụ thuộc: thu nhập bình quân tháng từ mọi nguồn không quá mức này
// (TT 87/2026/TT-BTC; trước đây 1tr theo TT 111/2013)
export const DEPENDENT_INCOME_LIMIT = 3_000_000;

// Mức lương tối thiểu vùng 2025 (đến 31/12/2025 - Nghị định 74/2024)
export const REGIONAL_MINIMUM_WAGES_2025 = {
  1: { name: 'Vùng I', wage: 4_960_000, description: 'Nội thành Hà Nội, TP.HCM, Hải Phòng...' },
  2: { name: 'Vùng II', wage: 4_410_000, description: 'Các thành phố thuộc tỉnh, huyện ngoại thành...' },
  3: { name: 'Vùng III', wage: 3_860_000, description: 'Thị xã, các huyện thuộc các tỉnh...' },
  4: { name: 'Vùng IV', wage: 3_450_000, description: 'Các huyện miền núi, vùng sâu vùng xa...' },
};

// Mức lương tối thiểu vùng 2026 (từ 01/01/2026 - Nghị định 293/2025).
// Địa bàn chia theo xã, phường của 34 tỉnh, thành sau sắp xếp (Phụ lục NĐ 293/2025).
export const REGIONAL_MINIMUM_WAGES_2026 = {
  1: { name: 'Vùng I', wage: 5_310_000, description: 'Phần lớn Hà Nội, TP.HCM, Hải Phòng; một phần Quảng Ninh, Đồng Nai, Tây Ninh' },
  2: { name: 'Vùng II', wage: 4_730_000, description: 'Xã, phường Vùng II theo NĐ 293/2025 (VD: trung tâm Đà Nẵng)' },
  3: { name: 'Vùng III', wage: 4_140_000, description: 'Xã, phường Vùng III theo NĐ 293/2025' },
  4: { name: 'Vùng IV', wage: 3_700_000, description: 'Các xã còn lại theo NĐ 293/2025' },
};

// Mức lương tối thiểu vùng 2027 (từ 01/01/2027 - Nghị định 399/2026)
export const REGIONAL_MINIMUM_WAGES_2027 = {
  1: { name: 'Vùng I', wage: 5_700_000, description: 'Phần lớn Hà Nội, TP.HCM, Hải Phòng; một phần Quảng Ninh, Đồng Nai, Tây Ninh' },
  2: { name: 'Vùng II', wage: 5_080_000, description: 'Xã, phường Vùng II theo NĐ 399/2026' },
  3: { name: 'Vùng III', wage: 4_450_000, description: 'Xã, phường Vùng III theo NĐ 399/2026' },
  4: { name: 'Vùng IV', wage: 4_040_000, description: 'Các xã còn lại theo NĐ 399/2026' },
};

export type RegionType = 1 | 2 | 3 | 4;

// Lấy lương tối thiểu vùng theo ngày
export function getRegionalMinimumWages(date: Date = new Date()) {
  if (date >= EFFECTIVE_DATES.REGIONAL_MINIMUM_WAGE_2027) {
    return REGIONAL_MINIMUM_WAGES_2027;
  }
  if (date >= EFFECTIVE_DATES.REGIONAL_MINIMUM_WAGE_2026) {
    return REGIONAL_MINIMUM_WAGES_2026;
  }
  return REGIONAL_MINIMUM_WAGES_2025;
}

// Lương cơ sở (dùng để tính mức đóng BHXH tối đa)
export const BASE_SALARY = 2_340_000; // Lương cơ sở từ 01/07/2024 (đến 30/6/2026)
export const BASE_SALARY_2026 = 2_530_000; // Lương cơ sở từ 01/7/2026 (NĐ 161/2026/NĐ-CP)

/** Social Insurance Law 41/2024/QH15 Article 31.1.đ: the contribution salary is never below the reference level */
export const lowInsuranceSalaryWarning = (salary?: number | string): string | null => {
  const value = Number(salary);
  return value > 0 && value < BASE_SALARY_2026
    ? `Thấp hơn mức đóng tối thiểu ${formatNumber(BASE_SALARY_2026)} đ (Luật Bảo hiểm xã hội 41/2024/QH15, Điều 31).`
    : null;
};

// Lấy lương cơ sở (mức tham chiếu) theo ngày
export function getBaseSalary(date: Date = new Date()): number {
  return date >= EFFECTIVE_DATES.BASE_SALARY_2026 ? BASE_SALARY_2026 : BASE_SALARY;
}

// Biểu thuế HIỆN HÀNH (7 bậc)
export const OLD_TAX_BRACKETS = [
  { min: 0, max: 5_000_000, rate: 0.05, deduction: 0 },
  { min: 5_000_000, max: 10_000_000, rate: 0.10, deduction: 250_000 },
  { min: 10_000_000, max: 18_000_000, rate: 0.15, deduction: 750_000 },
  { min: 18_000_000, max: 32_000_000, rate: 0.20, deduction: 1_650_000 },
  { min: 32_000_000, max: 52_000_000, rate: 0.25, deduction: 3_250_000 },
  { min: 52_000_000, max: 80_000_000, rate: 0.30, deduction: 5_850_000 },
  { min: 80_000_000, max: Infinity, rate: 0.35, deduction: 9_850_000 },
];

// Biểu thuế MỚI 2026 (5 bậc)
export const NEW_TAX_BRACKETS = [
  { min: 0, max: 10_000_000, rate: 0.05, deduction: 0 },
  { min: 10_000_000, max: 30_000_000, rate: 0.10, deduction: 500_000 },
  { min: 30_000_000, max: 60_000_000, rate: 0.20, deduction: 3_500_000 },
  { min: 60_000_000, max: 100_000_000, rate: 0.30, deduction: 9_500_000 },
  { min: 100_000_000, max: Infinity, rate: 0.35, deduction: 14_500_000 },
];

// Mức giảm trừ gia cảnh
export const OLD_DEDUCTIONS = {
  personal: 11_000_000, // Bản thân
  dependent: 4_400_000, // Mỗi người phụ thuộc
};

export const NEW_DEDUCTIONS = {
  personal: 15_500_000, // Bản thân
  dependent: 6_200_000, // Mỗi người phụ thuộc
};

// ===== DATE-AWARE TAX CONFIG =====

export interface TaxConfig {
  brackets: typeof OLD_TAX_BRACKETS;
  deductions: typeof OLD_DEDUCTIONS;
  isNew2026: boolean;
  lawName: string;
  effectiveDate: Date;
}

/**
 * Lấy cấu hình thuế dựa trên ngày hiện tại
 * - Trước 01/01/2026: Luật Thuế TNCN 2007 (7 bậc, giảm trừ 11M/4.4M)
 * - Từ 01/01/2026: Luật Thuế TNCN sửa đổi 2025 (5 bậc, giảm trừ 15.5M/6.2M)
 */
export function getTaxConfigForDate(date: Date = new Date()): TaxConfig {
  const is2026OrLater = date >= EFFECTIVE_DATES.NEW_TAX_LAW_2026;

  if (is2026OrLater) {
    return {
      brackets: NEW_TAX_BRACKETS,
      deductions: NEW_DEDUCTIONS,
      isNew2026: true,
      lawName: 'Luật Thuế TNCN 2025 (5 bậc)',
      effectiveDate: EFFECTIVE_DATES.NEW_TAX_LAW_2026,
    };
  }

  return {
    brackets: OLD_TAX_BRACKETS,
    deductions: OLD_DEDUCTIONS,
    isNew2026: false,
    lawName: 'Luật Thuế TNCN 2007 (7 bậc)',
    effectiveDate: new Date(2009, 0, 1), // Luật 04/2007/QH12 có hiệu lực 01/01/2009
  };
}

/**
 * Kiểm tra xem ngày có sau milestone không
 */
export function isAfterMilestone(
  date: Date,
  milestone: keyof typeof EFFECTIVE_DATES
): boolean {
  return date >= EFFECTIVE_DATES[milestone];
}

// Tỷ lệ bảo hiểm bắt buộc (người lao động đóng)
export const INSURANCE_RATES = {
  socialInsurance: 0.08, // BHXH 8%
  healthInsurance: 0.015, // BHYT 1.5%
  unemploymentInsurance: 0.01, // BHTN 1%
};

// Tổng tỷ lệ bảo hiểm (không bao gồm công đoàn) = 10.5%
export const TOTAL_INSURANCE_RATE = INSURANCE_RATES.socialInsurance + INSURANCE_RATES.healthInsurance + INSURANCE_RATES.unemploymentInsurance;

// Tỷ lệ công ty đóng
export const EMPLOYER_INSURANCE_RATES = {
  socialInsurance: 0.175, // BHXH 17.5%
  healthInsurance: 0.03, // BHYT 3%
  unemploymentInsurance: 0.01, // BHTN 1%
  unionFee: 0.02, // Công đoàn 2%
};

// Tỷ lệ công ty đóng theo ngày: BHXH (gồm quỹ TNLĐ-BNN) 17,3% trong 02–12/2027 (NĐ 424/2026/NĐ-CP)
export function getEmployerInsuranceRates(date: Date = new Date()) {
  const reduced =
    date >= EFFECTIVE_DATES.OCCUPATIONAL_FUND_REDUCED_2027 &&
    date < EFFECTIVE_DATES.OCCUPATIONAL_FUND_RESTORED_2028;
  return reduced ? { ...EMPLOYER_INSURANCE_RATES, socialInsurance: 0.173 } : EMPLOYER_INSURANCE_RATES;
}

// Mức lương tối đa đóng BHXH, BHYT (20 lần lương cơ sở/mức tham chiếu)
export const MAX_SOCIAL_INSURANCE_SALARY = 46_800_000; // 20 * 2.340.000 (đến 30/6/2026)
export const MAX_SOCIAL_INSURANCE_SALARY_2026 = 50_600_000; // 20 * 2.530.000 (từ 01/7/2026)

// Lương cơ sở 2.340.000 từ 01/7/2024 (NĐ 73/2024/NĐ-CP)
const BASE_SALARY_2024_DATE = new Date(2024, 6, 1);

// Lấy mức trần đóng BHXH, BHYT theo ngày
export function getMaxSocialInsuranceSalary(date: Date = new Date()): number {
  if (date < BASE_SALARY_2024_DATE) return 36_000_000; // 20 * 1.800.000 (đến 30/6/2024)
  return date >= EFFECTIVE_DATES.BASE_SALARY_2026
    ? MAX_SOCIAL_INSURANCE_SALARY_2026
    : MAX_SOCIAL_INSURANCE_SALARY;
}

// Mức lương tối đa đóng BHTN 2025 (20 lần lương tối thiểu vùng)
export const MAX_UNEMPLOYMENT_INSURANCE_SALARY_2025 = {
  1: 99_200_000, // Vùng I: 20 * 4.960.000
  2: 88_200_000, // Vùng II: 20 * 4.410.000
  3: 77_200_000, // Vùng III: 20 * 3.860.000
  4: 69_000_000, // Vùng IV: 20 * 3.450.000
};

// Mức lương tối đa đóng BHTN 2026 (từ 01/01/2026)
export const MAX_UNEMPLOYMENT_INSURANCE_SALARY_2026 = {
  1: 106_200_000, // Vùng I: 20 * 5.310.000
  2: 94_600_000,  // Vùng II: 20 * 4.730.000
  3: 82_800_000,  // Vùng III: 20 * 4.140.000
  4: 74_000_000,  // Vùng IV: 20 * 3.700.000
};

// Mức lương tối đa đóng BHTN 2027 (từ 01/01/2027)
export const MAX_UNEMPLOYMENT_INSURANCE_SALARY_2027 = {
  1: 114_000_000, // Vùng I: 20 * 5.700.000
  2: 101_600_000, // Vùng II: 20 * 5.080.000
  3: 89_000_000,  // Vùng III: 20 * 4.450.000
  4: 80_800_000,  // Vùng IV: 20 * 4.040.000
};

// Lấy mức BHTN cap theo ngày
export function getMaxUnemploymentInsuranceSalary(date: Date = new Date()) {
  if (date >= EFFECTIVE_DATES.REGIONAL_MINIMUM_WAGE_2027) {
    return MAX_UNEMPLOYMENT_INSURANCE_SALARY_2027;
  }
  if (date >= EFFECTIVE_DATES.REGIONAL_MINIMUM_WAGE_2026) {
    return MAX_UNEMPLOYMENT_INSURANCE_SALARY_2026;
  }
  return MAX_UNEMPLOYMENT_INSURANCE_SALARY_2025;
}

export interface InsuranceOptions {
  bhxh: boolean; // BHXH 8%
  bhyt: boolean; // BHYT 1.5%
  bhtn: boolean; // BHTN 1%
}

// ===== PHỤ CẤP (ALLOWANCES) =====

// Phụ cấp miễn thuế và chịu thuế
export interface AllowancesState {
  // Miễn thuế (trong mức khoán theo quy chế công ty)
  phone: number;          // Phụ cấp điện thoại
  transport: number;      // Xăng xe, đi lại
  hazardous: number;      // Phụ cấp độc hại (nếu đủ điều kiện)

  // Miễn thuế có giới hạn
  meal: number;           // Tiền ăn trưa/ăn ca (1,2tr/tháng từ 01/7/2026)
  clothing: number;       // Trang phục (max 5tr/năm miễn thuế)

  // Chịu thuế hoàn toàn
  housing: number;        // Tiền thuê nhà
  position: number;       // Phụ cấp chức vụ/trách nhiệm
}

export const DEFAULT_ALLOWANCES: AllowancesState = {
  meal: 0,
  phone: 0,
  transport: 0,
  hazardous: 0,
  clothing: 0,
  housing: 0,
  position: 0,
};

// Giới hạn phụ cấp miễn thuế
// Trang phục bằng tiền: theo mức chi được trừ TNDN (NĐ 253/2026 Điều 8.2.đ; NĐ 320/2025: 5tr/người/năm)
export const ALLOWANCE_LIMITS = {
  clothingYearlyMax: 5_000_000,   // 5tr/năm
  clothingMonthlyMax: 416_666,    // ~416.6k/tháng (5tr/12 làm tròn xuống)
};

// Tính toán phụ cấp miễn thuế và chịu thuế
export interface AllowancesBreakdown {
  taxExempt: number;      // Tổng miễn thuế
  taxable: number;        // Tổng chịu thuế
  total: number;          // Tổng cộng
  mealExempt: number;     // Phần tiền ăn ca miễn thuế
  mealTaxable: number;    // Phần tiền ăn ca chịu thuế (vượt mức)
  clothingExempt: number; // Phần trang phục miễn thuế
  clothingTaxable: number; // Phần trang phục chịu thuế (vượt mức)
}

export function calculateAllowancesBreakdown(
  allowances?: AllowancesState,
  date: Date = new Date()
): AllowancesBreakdown {
  if (!allowances) {
    return {
      taxExempt: 0,
      taxable: 0,
      total: 0,
      mealExempt: 0,
      mealTaxable: 0,
      clothingExempt: 0,
      clothingTaxable: 0,
    };
  }

  // Validate and default all fields to 0 if undefined/null (prevent NaN)
  const meal = allowances.meal ?? 0;
  const phone = allowances.phone ?? 0;
  const transport = allowances.transport ?? 0;
  const hazardous = allowances.hazardous ?? 0;
  const clothing = allowances.clothing ?? 0;
  const housing = allowances.housing ?? 0;
  const position = allowances.position ?? 0;

  // Tiền ăn ca: miễn đến mức trần theo ngày, phần vượt chịu thuế
  const mealLimit = getMealAllowanceLimit(date);
  const mealExempt = Math.min(meal, mealLimit);
  const mealTaxable = Math.max(0, meal - mealLimit);

  // Phần trang phục miễn thuế (tối đa 417k/tháng)
  const clothingExempt = Math.min(clothing, ALLOWANCE_LIMITS.clothingMonthlyMax);
  // Phần trang phục vượt mức → chịu thuế
  const clothingTaxable = Math.max(0, clothing - ALLOWANCE_LIMITS.clothingMonthlyMax);

  // Tổng miễn thuế
  const taxExempt = mealExempt + phone + transport + hazardous + clothingExempt;

  // Tổng chịu thuế
  const taxable = housing + position + clothingTaxable + mealTaxable;

  return {
    taxExempt,
    taxable,
    total: taxExempt + taxable,
    mealExempt,
    mealTaxable,
    clothingExempt,
    clothingTaxable,
  };
}

// Shared state interface for all tabs
export interface SharedTaxState {
  grossIncome: number;
  declaredSalary?: number;
  dependents: number;
  otherDeductions: number;
  hasInsurance: boolean;
  insuranceOptions: InsuranceOptions;
  region: RegionType;
  pensionContribution: number;
  // Multiple income sources
  otherIncome?: OtherIncomeState;
  // Phụ cấp
  allowances?: AllowancesState;
}

// Other income sources
export interface OtherIncomeState {
  freelance: number;         // Thu nhập tự do / dịch vụ
  rental: number;            // Cho thuê tài sản
  investment: number;        // Đầu tư (cổ tức, lãi đầu tư vốn)
  transfer: number;          // Chuyển nhượng chứng khoán (giá bán)
  lottery: number;           // Trúng thưởng
}

export const DEFAULT_OTHER_INCOME: OtherIncomeState = {
  freelance: 0,
  rental: 0,
  investment: 0,
  transfer: 0,
  lottery: 0,
};

// Tax rates for other income types
export const OTHER_INCOME_TAX_RATES = {
  freelance: 0.10,      // 10% tạm khấu trừ thù lao (tiền công) của cá nhân không ĐKKD
  rental: 0.05,         // 5% thuế TNCN + 5% VAT = 10% tổng
  rentalVAT: 0.05,      // VAT cho thuê tài sản
  investment: 0.05,     // 5% cổ tức, lãi
  transfer: 0.001,      // 0.1% giá chuyển nhượng (chứng khoán)
  lottery: 0.10,        // 10% phần vượt ngưỡng từng lần (getPerTransactionThreshold)
};

// Ngưỡng miễn thuế
export const OTHER_INCOME_THRESHOLDS = {
  rental2025: 100_000_000,  // Cho thuê tài sản dưới 100 triệu/năm (đến 31/12/2025)
  rental2026: 1_000_000_000,  // Cho thuê tài sản dưới 1 tỷ/năm (Nghị định 141/2026/NĐ-CP, từ 01/01/2026)
};

export function getRentalIncomeThreshold(date: Date = new Date()): number {
  return date >= EFFECTIVE_DATES.NEW_TAX_LAW_2026
    ? OTHER_INCOME_THRESHOLDS.rental2026
    : OTHER_INCOME_THRESHOLDS.rental2025;
}

export interface TaxInput {
  grossIncome: number; // Thu nhập gộp (lương thực tế)
  declaredSalary?: number; // Lương khai báo với nhà nước (nếu khác lương thực)
  dependents: number; // Số người phụ thuộc
  otherDeductions?: number; // Giảm trừ khác: từ thiện, nhân đạo... (hưu trí truyền qua pensionContribution)
  hasInsurance?: boolean; // Có đóng BHXH không (deprecated, dùng insuranceOptions)
  insuranceOptions?: InsuranceOptions; // Tùy chọn từng loại bảo hiểm
  region?: RegionType; // Vùng lương tối thiểu
  pensionContribution?: number; // Hưu trí tự nguyện + BH nhân thọ (xem getVoluntaryPensionCap)
  allowances?: AllowancesState; // Phụ cấp (ăn trưa, điện thoại, độc hại...)
}

export interface TaxResult {
  grossIncome: number;
  insuranceDeduction: number;
  insuranceDetail: InsuranceDetail; // Chi tiết BHXH, BHYT, BHTN
  personalDeduction: number;
  dependentDeduction: number;
  otherDeductions: number;
  totalDeductions: number;
  taxableIncome: number;
  taxAmount: number;
  netIncome: number;
  effectiveRate: number;
  taxBreakdown: TaxBreakdownItem[];
  // Phụ cấp
  allowancesBreakdown?: AllowancesBreakdown;
  totalIncome: number; // grossIncome + tổng phụ cấp
}

export interface TaxBreakdownItem {
  bracket: number;
  from: number;
  to: number;
  rate: number;
  taxableAmount: number;
  taxAmount: number;
}

export interface InsuranceDetail {
  bhxh: number;
  bhyt: number;
  bhtn: number;
  total: number;
}

// Default insurance options (all enabled)
export const DEFAULT_INSURANCE_OPTIONS: InsuranceOptions = {
  bhxh: true,
  bhyt: true,
  bhtn: true,
};

function calculateInsuranceDetailed(
  grossIncome: number,
  region: RegionType = 1,
  options: InsuranceOptions = DEFAULT_INSURANCE_OPTIONS,
  date: Date = new Date()
): InsuranceDetail {
  // BHXH và BHYT tính trên mức tối đa 20 lần lương cơ sở
  const bhxhBase = Math.min(grossIncome, getMaxSocialInsuranceSalary(date));
  const bhxh = options.bhxh ? bhxhBase * INSURANCE_RATES.socialInsurance : 0;
  const bhyt = options.bhyt ? bhxhBase * INSURANCE_RATES.healthInsurance : 0;

  // BHTN tính trên mức tối đa 20 lần lương tối thiểu vùng (date-aware)
  const maxBhtnByRegion = getMaxUnemploymentInsuranceSalary(date);
  const maxBhtn = maxBhtnByRegion[region];
  const bhtnBase = Math.min(grossIncome, maxBhtn);
  const bhtn = options.bhtn ? bhtnBase * INSURANCE_RATES.unemploymentInsurance : 0;

  return {
    bhxh,
    bhyt,
    bhtn,
    total: bhxh + bhyt + bhtn,
  };
}

function calculateInsurance(
  grossIncome: number,
  region: RegionType = 1,
  options: InsuranceOptions = DEFAULT_INSURANCE_OPTIONS,
  date: Date = new Date()
): number {
  return calculateInsuranceDetailed(grossIncome, region, options, date).total;
}

// Export for use in components
export function getInsuranceDetailed(
  grossIncome: number,
  region: RegionType = 1,
  options: InsuranceOptions = DEFAULT_INSURANCE_OPTIONS,
  date: Date = new Date()
): InsuranceDetail {
  return calculateInsuranceDetailed(grossIncome, region, options, date);
}

function calculateTaxWithBrackets(
  taxableIncome: number,
  brackets: typeof OLD_TAX_BRACKETS
): { tax: number; breakdown: TaxBreakdownItem[] } {
  if (taxableIncome <= 0) {
    return { tax: 0, breakdown: [] };
  }

  const breakdown: TaxBreakdownItem[] = [];
  let remainingIncome = taxableIncome;
  let totalTax = 0;

  for (let i = 0; i < brackets.length && remainingIncome > 0; i++) {
    const bracket = brackets[i];
    const bracketWidth = bracket.max - bracket.min;
    const taxableInBracket = Math.min(remainingIncome, bracketWidth);
    const taxInBracket = taxableInBracket * bracket.rate;

    breakdown.push({
      bracket: i + 1,
      from: bracket.min,
      to: bracket.max === Infinity ? bracket.min + taxableInBracket : bracket.max,
      rate: bracket.rate,
      taxableAmount: taxableInBracket,
      taxAmount: taxInBracket,
    });

    totalTax += taxInBracket;
    remainingIncome -= taxableInBracket;
  }

  return { tax: totalTax, breakdown };
}

// Thuế tiền lương cả năm khi quyết toán: biểu năm = biểu tháng × 12 (Luật 109/2025 Điều 9).
// Lấy trên TỔNG thu nhập tính thuế năm, không cộng thuế từng tháng.
export function calculateAnnualSalaryTax(
  annualTaxableIncome: number,
  brackets: typeof OLD_TAX_BRACKETS = NEW_TAX_BRACKETS
): number {
  return 12 * calculateTaxWithBrackets(annualTaxableIncome / 12, brackets).tax;
}

// Phương pháp tính nhanh
function calculateTaxQuick(
  taxableIncome: number,
  brackets: typeof OLD_TAX_BRACKETS
): number {
  if (taxableIncome <= 0) return 0;

  for (let i = brackets.length - 1; i >= 0; i--) {
    if (taxableIncome > brackets[i].min) {
      return taxableIncome * brackets[i].rate - brackets[i].deduction;
    }
  }
  return 0;
}

// Tính thuế tiền lương theo một bộ luật (biểu thuế + giảm trừ gia cảnh).
// Trần bảo hiểm và mức miễn phụ cấp lấy theo input.calculationDate (mặc định hôm nay).
function calculateSalaryTax(
  input: TaxInputWithDate,
  brackets: typeof OLD_TAX_BRACKETS,
  deductions: typeof OLD_DEDUCTIONS
): TaxResult {
  const {
    grossIncome,
    declaredSalary,
    dependents,
    otherDeductions: charityAndOther = 0,
    pensionContribution = 0,
    hasInsurance = true,
    insuranceOptions,
    region = 1,
    allowances,
  } = input;
  const date = input.calculationDate ?? new Date();

  // Hưu trí tự nguyện + BH nhân thọ chặn trần theo kỳ tính thuế; gộp vào "giảm trừ khác"
  const pensionDeduction = Math.min(Math.max(0, pensionContribution), getVoluntaryPensionCap(date));
  const otherDeductions = charityAndOther + pensionDeduction;

  // Lương đóng bảo hiểm (mặc định = lương thực nếu không khai báo riêng)
  const insuranceBaseSalary = declaredSalary ?? grossIncome;

  // Xác định các loại bảo hiểm được bật
  const insOptions: InsuranceOptions = insuranceOptions ?? {
    bhxh: hasInsurance,
    bhyt: hasInsurance,
    bhtn: hasInsurance,
  };

  // Tính phụ cấp miễn thuế và chịu thuế
  const allowancesBreakdown = calculateAllowancesBreakdown(allowances, date);

  // Tính bảo hiểm dựa trên lương đóng BH (có thể khác lương thực)
  const insuranceDetail = calculateInsuranceDetailed(insuranceBaseSalary, region, insOptions, date);
  const insuranceDeduction = insuranceDetail.total;
  const personalDeduction = deductions.personal;
  const dependentDeduction = dependents * deductions.dependent;

  const totalDeductions = insuranceDeduction + personalDeduction + dependentDeduction + otherDeductions;
  // Thu nhập tính thuế = lương thực + phụ cấp chịu thuế - các khoản giảm trừ
  const taxableIncome = Math.max(0, grossIncome + allowancesBreakdown.taxable - totalDeductions);

  const { tax, breakdown } = calculateTaxWithBrackets(taxableIncome, brackets);
  // Thu nhập thực nhận = lương + tổng phụ cấp - bảo hiểm - thuế
  const totalIncome = grossIncome + allowancesBreakdown.total;
  const netIncome = totalIncome - insuranceDeduction - tax;
  const effectiveRate = totalIncome > 0 ? (tax / totalIncome) * 100 : 0;

  return {
    grossIncome,
    insuranceDeduction,
    insuranceDetail,
    personalDeduction,
    dependentDeduction,
    otherDeductions,
    totalDeductions,
    taxableIncome,
    taxAmount: tax,
    netIncome,
    effectiveRate,
    taxBreakdown: breakdown,
    allowancesBreakdown,
    totalIncome,
  };
}

export function calculateOldTax(input: TaxInputWithDate): TaxResult {
  return calculateSalaryTax(input, OLD_TAX_BRACKETS, OLD_DEDUCTIONS);
}

export function calculateNewTax(input: TaxInputWithDate): TaxResult {
  return calculateSalaryTax(input, NEW_TAX_BRACKETS, NEW_DEDUCTIONS);
}

export function formatCurrency(amount: number | null | undefined): string {
  const safeAmount = Number.isFinite(amount) ? (amount as number) : 0;
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(safeAmount);
}

export function formatNumber(amount: number | null | undefined): string {
  const safeAmount = Number.isFinite(amount) ? (amount as number) : 0;
  return new Intl.NumberFormat('vi-VN').format(Math.round(safeAmount));
}

export function parseCurrency(value: string): number {
  const digits = value.replace(/[^\d]/g, '');
  if (!digits) return 0;
  if (digits.length > 15) return Number.MAX_SAFE_INTEGER;
  const numeric = parseInt(digits, 10) || 0;
  return Math.min(numeric, Number.MAX_SAFE_INTEGER);
}

// Tính thuế cho nhiều mức thu nhập (để vẽ biểu đồ)
export function calculateTaxRange(
  minIncome: number,
  maxIncome: number,
  step: number,
  dependents: number
): { income: number; oldTax: number; newTax: number; savings: number }[] {
  const results = [];
  for (let income = minIncome; income <= maxIncome; income += step) {
    const oldResult = calculateOldTax({ grossIncome: income, dependents });
    const newResult = calculateNewTax({ grossIncome: income, dependents });
    results.push({
      income,
      oldTax: oldResult.taxAmount,
      newTax: newResult.taxAmount,
      savings: oldResult.taxAmount - newResult.taxAmount,
    });
  }
  return results;
}

// ===== DATE-AWARE TAX CALCULATION =====

/** Ngày đại diện để lấy trần bảo hiểm, ngưỡng của một kỳ: năm hiện tại là hôm nay, năm khác là 31/12 */
export function getReferenceDate(year: number, now: Date = new Date()): Date {
  return year === now.getFullYear() ? now : new Date(year, 11, 31);
}

export interface TaxInputWithDate extends TaxInput {
  calculationDate?: Date; // Ngày tính thuế (mặc định = ngày hiện tại)
}

export interface TaxResultWithConfig extends TaxResult {
  taxConfig: TaxConfig; // Cấu hình thuế đang áp dụng
}

/**
 * Tính thuế tự động dựa trên ngày
 * - Tự động chọn biểu thuế và mức giảm trừ phù hợp
 * - Hỗ trợ tính thuế cho ngày trong quá khứ hoặc tương lai
 */
export function calculateTaxForDate(input: TaxInputWithDate): TaxResultWithConfig {
  const calculationDate = input.calculationDate ?? new Date();
  const taxConfig = getTaxConfigForDate(calculationDate);

  // Sử dụng hàm tính thuế tương ứng
  const result = taxConfig.isNew2026
    ? calculateNewTax(input)
    : calculateOldTax(input);

  return {
    ...result,
    taxConfig,
  };
}

/**
 * Kiểm tra ngày hiện tại có đang trong năm 2026 không
 */
export function isCurrentlyIn2026(): boolean {
  const now = new Date();
  return now >= EFFECTIVE_DATES.NEW_TAX_LAW_2026;
}

/**
 * Format ngày thành chuỗi dd/mm/yyyy
 */
export function formatDate(date: Date): string {
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

// ===== THUẾ THU NHẬP TỪ NGUỒN KHÁC =====

export interface OtherIncomeTaxResult {
  freelance: {
    income: number;
    tax: number;
    rate: number;
    note: string;
  };
  rental: {
    income: number;
    taxPIT: number;     // Thuế TNCN
    taxVAT: number;     // VAT
    totalTax: number;
    rate: number;
    note: string;
  };
  investment: {
    income: number;
    tax: number;
    rate: number;
    note: string;
  };
  transfer: {
    income: number;
    tax: number;
    rate: number;
    note: string;
  };
  lottery: {
    income: number;
    taxableAmount: number;
    tax: number;
    rate: number;
    note: string;
  };
  totalIncome: number;
  totalTax: number;
  totalNet: number;
}

// Tính thuế cho các nguồn thu nhập khác
export function calculateOtherIncomeTax(
  otherIncome: OtherIncomeState,
  calculationDate: Date = new Date()
): OtherIncomeTaxResult {
  const isNewLaw = calculationDate >= EFFECTIVE_DATES.NEW_TAX_LAW_2026;
  // 1. Thu nhập từ dịch vụ / Freelance
  // Cá nhân không đăng ký kinh doanh: 10% trên doanh thu
  const freelanceTax = otherIncome.freelance * OTHER_INCOME_TAX_RATES.freelance;

  // 2. Thu nhập từ cho thuê tài sản
  // 2025: áp dụng khi doanh thu > 100 triệu/năm, tính trên toàn bộ doanh thu
  // 2026: áp dụng khi doanh thu > 1 tỷ/năm (NĐ 141/2026), PIT trên phần vượt ngưỡng
  const rentalThreshold = getRentalIncomeThreshold(calculationDate);
  const isRentalTaxable = otherIncome.rental > rentalThreshold;
  const rentalPITBase = isRentalTaxable
    ? (isNewLaw ? otherIncome.rental - rentalThreshold : otherIncome.rental)
    : 0;
  const rentalPITBeforeReduction = rentalPITBase * OTHER_INCOME_TAX_RATES.rental;
  // Giảm 30% kỳ 2026, 2027 (NĐ 398/2026/NĐ-CP); GTGT không giảm
  const rentalReduction = Math.round(
    rentalPITBeforeReduction * getBusinessPitReductionRate(calculationDate.getFullYear(), otherIncome.rental)
  );
  const rentalPIT = rentalPITBeforeReduction - rentalReduction;
  const rentalVAT = isRentalTaxable ? otherIncome.rental * OTHER_INCOME_TAX_RATES.rentalVAT : 0;

  // 3. Thu nhập từ đầu tư (cổ tức, lãi tiền gửi)
  // Thuế suất: 5%
  const investmentTax = otherIncome.investment * OTHER_INCOME_TAX_RATES.investment;

  // 4. Thu nhập từ chuyển nhượng chứng khoán
  // Thuế suất: 0.1% trên giá chuyển nhượng
  const transferTax = otherIncome.transfer * OTHER_INCOME_TAX_RATES.transfer;

  // 5. Thu nhập từ trúng thưởng
  // Thuế suất: 10% phần vượt ngưỡng (date-aware: 10tr, 20tr từ 01/7/2026)
  const lotteryThreshold = getPerTransactionThreshold(calculationDate);
  const lotteryTaxable = Math.max(0, otherIncome.lottery - lotteryThreshold);
  const lotteryTax = lotteryTaxable * OTHER_INCOME_TAX_RATES.lottery;

  const totalIncome = otherIncome.freelance + otherIncome.rental +
    otherIncome.investment + otherIncome.transfer + otherIncome.lottery;
  const totalTax = freelanceTax + rentalPIT + rentalVAT + investmentTax + transferTax + lotteryTax;

  return {
    freelance: {
      income: otherIncome.freelance,
      tax: freelanceTax,
      rate: OTHER_INCOME_TAX_RATES.freelance * 100,
      note: `10% tạm khấu trừ (từ ${formatNumber(getCasualWithholdingThreshold(calculationDate))}/lần), quyết toán lũy tiến cùng tiền lương`,
    },
    rental: {
      income: otherIncome.rental,
      taxPIT: rentalPIT,
      taxVAT: rentalVAT,
      totalTax: rentalPIT + rentalVAT,
      rate: isRentalTaxable
        ? (OTHER_INCOME_TAX_RATES.rental + OTHER_INCOME_TAX_RATES.rentalVAT) * 100
        : 0,
      note: isRentalTaxable
        ? (isNewLaw
          ? `5% TNCN (phần vượt ${formatNumber(rentalThreshold)}/năm${rentalReduction > 0 ? ', giảm 30%' : ''}) + 5% VAT`
          : `5% TNCN + 5% VAT (doanh thu > ${formatNumber(rentalThreshold)}/năm)`)
        : `Miễn thuế dưới ${formatNumber(rentalThreshold)}/năm`,
    },
    investment: {
      income: otherIncome.investment,
      tax: investmentTax,
      rate: OTHER_INCOME_TAX_RATES.investment * 100,
      note: '5% cổ tức, lãi cho vay, lãi trái phiếu doanh nghiệp (lãi tiền gửi được miễn)',
    },
    transfer: {
      income: otherIncome.transfer,
      tax: transferTax,
      rate: OTHER_INCOME_TAX_RATES.transfer * 100,
      note: '0,1% giá bán chứng khoán',
    },
    lottery: {
      income: otherIncome.lottery,
      taxableAmount: lotteryTaxable,
      tax: lotteryTax,
      rate: OTHER_INCOME_TAX_RATES.lottery * 100,
      note: `10% phần vượt ${formatNumber(lotteryThreshold)}`,
    },
    totalIncome,
    totalTax,
    totalNet: totalIncome - totalTax,
  };
}

// ===== CHI PHÍ NHÀ TUYỂN DỤNG (EMPLOYER COST) =====

export interface EmployerInsuranceDetail {
  bhxh: number;        // BHXH 17,5% (17,3% trong 02–12/2027)
  bhyt: number;        // BHYT 3%
  bhtn: number;        // BHTN 1%
  unionFee: number;    // Công đoàn 2% (tùy chọn)
  total: number;
}

export interface EmployerCostResult {
  grossSalary: number;
  employerInsurance: EmployerInsuranceDetail;
  totalEmployerCost: number;
  yearlyEmployerCost: number;
  employeeInsurance: InsuranceDetail;
  employeeTax: number;
  employeeNetIncome: number;
  // Tỷ lệ
  insurancePercentOfGross: number;
  totalCostPercentOfGross: number;
}

export function calculateEmployerInsurance(
  grossIncome: number,
  region: RegionType = 1,
  options: InsuranceOptions = DEFAULT_INSURANCE_OPTIONS,
  includeUnionFee: boolean = false,
  date: Date = new Date()
): EmployerInsuranceDetail {
  // BHXH và BHYT giới hạn ở 20 lần lương cơ sở (date-aware)
  const rates = getEmployerInsuranceRates(date);
  const bhxhBhytBase = Math.min(grossIncome, getMaxSocialInsuranceSalary(date));
  const bhxh = options.bhxh ? bhxhBhytBase * rates.socialInsurance : 0;
  const bhyt = options.bhyt ? bhxhBhytBase * rates.healthInsurance : 0;

  // BHTN giới hạn ở 20 lần lương tối thiểu vùng (date-aware)
  const maxBhtnByRegion = getMaxUnemploymentInsuranceSalary(date);
  const maxBhtn = maxBhtnByRegion[region];
  const bhtnBase = Math.min(grossIncome, maxBhtn);
  const bhtn = options.bhtn ? bhtnBase * rates.unemploymentInsurance : 0;

  // Kinh phí công đoàn 2% quỹ lương làm căn cứ đóng BHXH (Luật Công đoàn 2024 Điều 29),
  // nên cùng trần 20 lần lương cơ sở như BHXH và bằng 0 khi không đóng BHXH
  const unionFee = includeUnionFee && options.bhxh ? bhxhBhytBase * rates.unionFee : 0;

  return {
    bhxh,
    bhyt,
    bhtn,
    unionFee,
    total: bhxh + bhyt + bhtn + unionFee,
  };
}

export function getFullEmployerCostResult(input: {
  grossIncome: number;
  declaredSalary?: number;
  dependents: number;
  region: RegionType;
  insuranceOptions: InsuranceOptions;
  includeUnionFee?: boolean;
  useNewLaw?: boolean;
  allowances?: AllowancesState;
  calculationDate?: Date; // Thời điểm áp dụng (mặc định = hôm nay)
}): EmployerCostResult {
  const {
    grossIncome,
    declaredSalary,
    dependents,
    region,
    insuranceOptions,
    includeUnionFee = false,
    useNewLaw = true,
    allowances,
    calculationDate = new Date(),
  } = input;

  // Sử dụng lương khai báo cho bảo hiểm nếu có
  const insuranceBase = declaredSalary ?? grossIncome;

  // Tính bảo hiểm phía công ty
  const employerInsurance = calculateEmployerInsurance(insuranceBase, region, insuranceOptions, includeUnionFee, calculationDate);

  // Tính bảo hiểm phía nhân viên
  const employeeInsurance = getInsuranceDetailed(insuranceBase, region, insuranceOptions, calculationDate);

  // Tính thuế
  const taxResult = useNewLaw
    ? calculateNewTax({
        grossIncome,
        declaredSalary,
        dependents,
        insuranceOptions,
        region,
        allowances,
        calculationDate,
      })
    : calculateOldTax({
        grossIncome,
        declaredSalary,
        dependents,
        insuranceOptions,
        region,
        allowances,
        calculationDate,
      });

  const totalEmployerCost = grossIncome + employerInsurance.total;
  // Trần, tỷ lệ đóng đổi giữa năm (01/7/2026, 02/2027) nên cộng từng tháng của năm đang xét
  const costYear = (calculationDate ?? new Date()).getFullYear();
  const yearlyEmployerCost = Array.from({ length: 12 }, (_, month) =>
    grossIncome + calculateEmployerInsurance(insuranceBase, region, insuranceOptions, includeUnionFee, new Date(costYear, month, 1)).total
  ).reduce((sum, cost) => sum + cost, 0);

  return {
    grossSalary: grossIncome,
    employerInsurance,
    totalEmployerCost,
    yearlyEmployerCost,
    employeeInsurance,
    employeeTax: taxResult.taxAmount,
    employeeNetIncome: taxResult.netIncome,
    insurancePercentOfGross: grossIncome > 0 ? (employerInsurance.total / grossIncome) * 100 : 0,
    totalCostPercentOfGross: grossIncome > 0 ? (totalEmployerCost / grossIncome) * 100 : 0,
  };
}
