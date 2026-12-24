// Tính thuế TNCN theo năm - So sánh các kịch bản
// Thuế tiền lương của cá nhân cư trú xác định theo kỳ NĂM và quyết toán
// (Luật Thuế TNCN 109/2025/QH15 Điều 8, 9; NĐ 253/2026/NĐ-CP Điều 51):
// thưởng cộng vào thu nhập năm, giảm trừ gia cảnh tính đủ 12 tháng.
import {
  OLD_TAX_BRACKETS,
  NEW_TAX_BRACKETS,
  OLD_DEDUCTIONS,
  NEW_DEDUCTIONS,
  DEFAULT_INSURANCE_OPTIONS,
  getInsuranceDetailed,
  calculateAnnualSalaryTax,
  RegionType,
  formatCurrency,
  InsuranceDetail,
} from './taxCalculator';

// ===== INTERFACES =====

export interface MonthlyEntry {
  month: number;        // 1-12 (hoặc 13, 14 cho thưởng)
  grossIncome: number;
  isBonus?: boolean;    // Tháng thưởng
  label?: string;       // Nhãn hiển thị (VD: "Thưởng T13")
}

export interface YearScenario {
  id: string;
  name: string;
  year: number;
  months: MonthlyEntry[];      // 12 tháng thường
  bonusMonths: MonthlyEntry[]; // Tháng thưởng (13, 14)
  dependents: number;
  hasInsurance: boolean;
  region: RegionType;
  declaredSalary?: number;     // Lương khai báo (nếu khác)
}

export interface MonthlyResult {
  month: number;
  grossIncome: number;
  insurance: number;           // Dòng thưởng = 0: thưởng không thuộc tiền lương đóng BHXH
  insuranceDetail: InsuranceDetail;
  usedLaw: 'old' | 'new';
  isBonus?: boolean;
  label?: string;
}

export interface YearlyResult {
  scenarioId: string;
  scenarioName: string;
  year: number;
  totalGross: number;
  totalInsurance: number;
  taxableIncome: number;       // Thu nhập tính thuế cả năm
  totalTax: number;            // Thuế phải nộp cả năm (sau quyết toán)
  totalNet: number;
  effectiveRate: number;       // Thuế suất thực tế
  monthlyBreakdown: MonthlyResult[];
  oldLawMonths: number;        // Số tháng lương áp dụng luật cũ
  newLawMonths: number;        // Số tháng lương áp dụng luật mới
}

export interface TwoYearResult {
  first: YearlyResult;   // năm đầu của cặp so sánh
  second: YearlyResult;  // năm sau
  combinedGross: number;
  combinedTax: number;
  combinedNet: number;
  combinedEffectiveRate: number;
}

export interface StrategyComparison {
  strategies: TwoYearResult[];
  bestStrategy: number;        // Index của chiến lược tốt nhất
  maxSavings: number;          // Tiết kiệm tối đa so với chiến lược đầu tiên
  description: string;
}

// ===== CALCULATION FUNCTIONS =====

/**
 * Luật áp dụng cho thu nhập tiền lương theo kỳ tính thuế:
 * - 2025: Luật cũ (7 bậc, 11tr/4,4tr)
 * - Từ 2026: Luật mới (5 bậc, 15,5tr/6,2tr) cho cả năm (Luật 109/2025 Điều 29; NĐ 253/2026 Điều 69)
 */
function getLawForYear(year: number): 'old' | 'new' {
  return year <= 2025 ? 'old' : 'new';
}

const NO_INSURANCE = { bhxh: false, bhyt: false, bhtn: false };

/**
 * Bảo hiểm bắt buộc của 1 tháng lương (trần theo ngày của tháng đó).
 * Dòng thưởng: không đóng BH (thưởng không thuộc tiền lương đóng BHXH).
 */
function calculateMonthRow(
  entry: MonthlyEntry,
  year: number,
  hasInsurance: boolean,
  region: RegionType = 1,
  declaredSalary?: number
): MonthlyResult {
  const { month, isBonus, label } = entry;
  const grossIncome = Math.max(0, entry.grossIncome || 0);
  const insuranceBase = isBonus ? 0 : Math.max(0, declaredSalary ?? grossIncome);
  const insuranceDetail = getInsuranceDetailed(
    insuranceBase,
    region,
    hasInsurance ? DEFAULT_INSURANCE_OPTIONS : NO_INSURANCE,
    new Date(year, Math.min(Math.max(month, 1), 12) - 1, 1)
  );

  return {
    month,
    grossIncome,
    insurance: insuranceDetail.total,
    insuranceDetail,
    usedLaw: getLawForYear(year),
    isBonus,
    label,
  };
}

/**
 * Tính thuế cả năm cho 1 scenario theo quyết toán:
 * TNTT năm = Σ thu nhập (lương + thưởng) − Σ BH (chỉ trên lương) − 12 × (giảm trừ bản thân + NPT)
 */
export function calculateYearlyTax(scenario: YearScenario): YearlyResult {
  const { id, name, year, months, bonusMonths, hasInsurance, region, declaredSalary } = scenario;
  const dependents = Math.max(0, Math.floor(scenario.dependents || 0));
  const law = getLawForYear(year);
  const deductions = law === 'old' ? OLD_DEDUCTIONS : NEW_DEDUCTIONS;

  const monthlyBreakdown = [...months, ...bonusMonths].map(entry =>
    calculateMonthRow(entry, year, hasInsurance, region, declaredSalary)
  );

  const totalGross = monthlyBreakdown.reduce((sum, m) => sum + m.grossIncome, 0);
  const totalInsurance = monthlyBreakdown.reduce((sum, m) => sum + m.insurance, 0);
  const annualDeductions = 12 * (deductions.personal + dependents * deductions.dependent);
  const taxableIncome = Math.max(0, totalGross - totalInsurance - annualDeductions);
  const totalTax = calculateAnnualSalaryTax(taxableIncome, law === 'old' ? OLD_TAX_BRACKETS : NEW_TAX_BRACKETS);
  const totalNet = totalGross - totalInsurance - totalTax;

  const effectiveRate = totalGross > 0 ? (totalTax / totalGross) * 100 : 0;
  const salaryMonths = months.length;

  return {
    scenarioId: id,
    scenarioName: name,
    year,
    totalGross,
    totalInsurance,
    taxableIncome,
    totalTax,
    totalNet,
    effectiveRate,
    monthlyBreakdown,
    oldLawMonths: law === 'old' ? salaryMonths : 0,
    newLawMonths: law === 'new' ? salaryMonths : 0,
  };
}

/**
 * Tính tổng 2 năm cho 1 chiến lược
 */
export function calculateTwoYearStrategy(
  firstScenario: YearScenario,
  secondScenario: YearScenario
): TwoYearResult {
  const first = calculateYearlyTax(firstScenario);
  const second = calculateYearlyTax(secondScenario);

  const combinedGross = first.totalGross + second.totalGross;
  const combinedTax = first.totalTax + second.totalTax;
  const combinedNet = first.totalNet + second.totalNet;
  const combinedEffectiveRate = combinedGross > 0 ? (combinedTax / combinedGross) * 100 : 0;

  return {
    first,
    second,
    combinedGross,
    combinedTax,
    combinedNet,
    combinedEffectiveRate,
  };
}

/**
 * Hai chiến lược chỉ so sánh thuế được khi tổng thu nhập 2 năm bằng nhau
 * (thu nhập nhiều hơn thì thuế cao hơn là đương nhiên, không phải "tốn thêm").
 */
export function isSameIncome(a: TwoYearResult, b: TwoYearResult): boolean {
  return Math.abs(a.combinedGross - b.combinedGross) < 1;
}

/**
 * So sánh nhiều chiến lược (cùng tổng thu nhập với chiến lược 1) và tìm chiến lược thuế thấp nhất
 */
export function compareStrategies(strategies: TwoYearResult[]): StrategyComparison {
  if (strategies.length === 0) {
    return {
      strategies: [],
      bestStrategy: -1,
      maxSavings: 0,
      description: 'Không có chiến lược để so sánh',
    };
  }

  // Tìm chiến lược có thuế thấp nhất trong các chiến lược cùng tổng thu nhập
  let bestIndex = 0;
  let minTax = strategies[0].combinedTax;

  for (let i = 1; i < strategies.length; i++) {
    if (isSameIncome(strategies[i], strategies[0]) && strategies[i].combinedTax < minTax) {
      minTax = strategies[i].combinedTax;
      bestIndex = i;
    }
  }

  // Tính số tiền tiết kiệm so với chiến lược đầu tiên
  const baseTax = strategies[0].combinedTax;
  const maxSavings = baseTax - minTax;

  const description = maxSavings > 0
    ? `Chiến lược ${bestIndex + 1} tiết kiệm ${formatCurrency(maxSavings)} so với chiến lược 1`
    : 'Các chiến lược có mức thuế tương đương';

  return {
    strategies,
    bestStrategy: bestIndex,
    maxSavings,
    description,
  };
}

// ===== PRESET SCENARIOS =====

/**
 * Tạo danh sách 12 tháng với lương giống nhau
 */
export function createUniformMonths(monthlySalary: number): MonthlyEntry[] {
  return Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    grossIncome: monthlySalary,
    isBonus: false,
  }));
}

/**
 * Tạo tháng thưởng
 */
export function createBonusMonth(
  monthNumber: number,
  amount: number,
  label?: string
): MonthlyEntry {
  return {
    month: monthNumber,
    grossIncome: amount,
    isBonus: true,
    label: label ?? `Thưởng T${monthNumber}`,
  };
}

/** Năm đầu của cặp so sánh: 2025 → 2026 hoặc 2026 → 2027 */
export type FromYear = 2025 | 2026;

/** Giá trị lạ (link chia sẻ sửa tay, link cũ thiếu trường) coi như cặp 2025 → 2026 */
export const normalizeFromYear = (value: unknown): FromYear => (value === 2026 ? 2026 : 2025);

export interface PresetConfig {
  id: string;
  name: (from: FromYear) => string;
  description: (from: FromYear) => string;
  create: (
    monthlySalary: number,
    dependents: number,
    hasInsurance: boolean,
    region: RegionType,
    bonusAmount?: number,
    from?: FromYear
  ) => { first: YearScenario; second: YearScenario };
}

/**
 * Preset 1: Bình thường - Thưởng T13 mỗi năm trả vào tháng 12 của năm đó
 */
export const PRESET_NORMAL: PresetConfig = {
  id: 'normal',
  name: () => 'Bình thường',
  description: (from) => `Thưởng T13 mỗi năm trả vào tháng 12 của năm đó (T12/${from} và T12/${from + 1}).`,
  create: (monthlySalary, dependents, hasInsurance, region, bonusAmount, from = 2025) => {
    const bonus = bonusAmount ?? monthlySalary;
    const scenario = (year: number): YearScenario => ({
      id: `normal-${year}`,
      name: `${year} (13 tháng)`,
      year,
      months: createUniformMonths(monthlySalary),
      bonusMonths: [createBonusMonth(13, bonus, `Thưởng T13/${year} (T12/${year})`)],
      dependents,
      hasInsurance,
      region,
    });
    return { first: scenario(from), second: scenario(from + 1) };
  },
};

/**
 * Preset 2: Thưởng T13 của năm đầu nhận vào T1 năm sau - cùng tổng thu nhập 2 năm với Preset 1
 * - Năm đầu: 12 tháng lương (không thưởng)
 * - Năm sau: 12 tháng lương + 2 thưởng
 * Thời điểm xác định thu nhập là lúc nhận (Luật 109/2025 Điều 8.3) nên thưởng nhận sang năm sau
 * được quyết toán theo năm sau; tháng nhận trong năm không đổi thuế năm.
 * Cặp 2025 → 2026 là hồi cứu (luật cũ sang luật mới); cặp 2026 → 2027 cùng biểu thuế.
 */
export const PRESET_DEFER_BONUS: PresetConfig = {
  id: 'defer-bonus',
  name: (from) => `Dời thưởng sang ${from + 1}`,
  description: (from) =>
    from === 2025
      ? 'Hồi cứu: thưởng T13/2025 nhận vào T1/2026 nên tính vào quyết toán năm 2026 theo luật mới.'
      : 'Thưởng T13/2026 nhận vào T1/2027 nên tính vào quyết toán năm 2027. Hai năm cùng biểu thuế.',
  create: (monthlySalary, dependents, hasInsurance, region, bonusAmount, from = 2025) => {
    const bonus = bonusAmount ?? monthlySalary;
    const next = from + 1;
    const common = { dependents, hasInsurance, region };
    return {
      first: {
        ...common,
        id: `defer-${from}`,
        name: `${from} (12 tháng)`,
        year: from,
        months: createUniformMonths(monthlySalary),
        bonusMonths: [],
      },
      second: {
        ...common,
        id: `defer-${next}`,
        name: `${next} (14 tháng)`,
        year: next,
        months: createUniformMonths(monthlySalary),
        bonusMonths: [
          createBonusMonth(13, bonus, `Thưởng T13/${from} (T1/${next})`),
          createBonusMonth(14, bonus, `Thưởng T13/${next} (T12/${next})`),
        ],
      },
    };
  },
};

export const PRESETS: PresetConfig[] = [
  PRESET_NORMAL,
  PRESET_DEFER_BONUS,
];

/**
 * Preset theo id đã lưu (snapshot/URL). 'optimize' (bản cũ: thưởng T13/2025 vào T1/2026)
 * nay trùng 'defer-bonus' vì thuế tính theo năm; id lạ → preset mặc định.
 */
export function findPreset(id: string | null): PresetConfig | null {
  if (id === null) return null;
  const normalizedId = id === 'optimize' ? PRESET_DEFER_BONUS.id : id;
  return PRESETS.find(p => p.id === normalizedId) ?? PRESET_NORMAL;
}
