/**
 * Thuế hộ kinh doanh, cá nhân kinh doanh cư trú
 *
 * Căn cứ:
 * - Luật Thuế TNCN 109/2025/QH15 Điều 7 (khoản 1 sửa đổi bởi Luật 09/2026/QH16 Điều 1)
 * - Luật Thuế GTGT 48/2024/QH15 Điều 12.2 (tỷ lệ % trên doanh thu); khoản 25 Điều 5 sửa bởi Luật 09/2026/QH16
 * - NĐ 68/2026/NĐ-CP (sửa đổi bởi NĐ 141/2026/NĐ-CP: ngưỡng 01 tỷ đồng), TT 18/2026/TT-BTC
 * - Phụ lục danh mục ngành, nghề NĐ 253/2026/NĐ-CP
 * - Luật 33/2026/QH16: từ kỳ tính thuế 2027 được chọn phương pháp tỷ lệ khi DT ≤ 10 tỷ;
 *   miễn TNCN thu nhập từ suất ăn cho cơ sở giáo dục, khám chữa bệnh
 * - NQ 43/2026/QH16, NĐ 398/2026/NĐ-CP: giảm 30% thuế TNCN kinh doanh kỳ 2026, 2027
 *   khi tổng doanh thu năm ≤ 10 tỷ
 * - NQ 204/2025/QH15, NĐ 174/2025/NĐ-CP: giảm 20% mức tỷ lệ GTGT đến hết 31/12/2026
 *
 * Từ kỳ tính thuế 2026 (bỏ thuế khoán từ 01/01/2026):
 * - Tổng doanh thu năm ≤ 1 tỷ: không nộp TNCN, GTGT; thông báo doanh thu (Mẫu 01/TKN-CNKD) chậm nhất 31/01 năm sau.
 * - Trên 1 tỷ: GTGT = toàn bộ doanh thu × tỷ lệ ngành; TNCN theo
 *   + phương pháp thu nhập (kỳ 2026: bắt buộc với hộ thuộc diện trên 3 tỷ ngay từ đầu năm; từ 2027 khi DT > 10 tỷ): (DT − chi phí) × 15%/17%/20%
 *     theo mốc 3 tỷ, 50 tỷ (không đổi năm 2027)
 *   + phương pháp tỷ lệ (chọn khi 1 tỷ < DT ≤ 3 tỷ, giữ hết năm 2026 dù thực tế vượt 3 tỷ; từ 2027 ≤ 10 tỷ): (DT − 1 tỷ) × tỷ lệ ngành
 * Năm 2025: ngưỡng 100 triệu, thuế khoán trên toàn bộ doanh thu (chỉ dùng để so sánh).
 */

import { DIRECT_RATE_REDUCTION, isVATReductionPeriod } from './vatCalculator';

export const BUSINESS_TAX_YEARS = [2025, 2026, 2027, 2028] as const;
export type BusinessTaxYear = (typeof BUSINESS_TAX_YEARS)[number];

/** Năm chọn sẵn trên giao diện: năm hiện tại, chặn trong 2026–2028 */
export function getDefaultBusinessYear(now: Date = new Date()): BusinessTaxYear {
  return Math.min(2028, Math.max(2026, now.getFullYear())) as BusinessTaxYear;
}

// Nhóm ngành (Luật 109/2025 Điều 7.3; Phụ lục NĐ 253/2026)
export type BusinessCategory =
  | 'distribution'      // Phân phối, cung cấp hàng hóa
  | 'services'          // Dịch vụ, xây dựng không bao thầu NVL
  | 'rental_agency'     // Cho thuê tài sản (trừ BĐS), đại lý bảo hiểm, xổ số, bán hàng đa cấp
  | 'production'        // Sản xuất, vận tải, dịch vụ gắn với hàng hóa, xây dựng có bao thầu NVL
  | 'digital_content'   // Nội dung thông tin số: giải trí, trò chơi, phim, ảnh, nhạc số, quảng cáo số
  | 'other';            // Hoạt động kinh doanh khác

// Phương pháp tính TNCN. Key 'khoan' giữ để tương thích; từ 2026 là phương pháp
// tỷ lệ % trên doanh thu (Luật Điều 7.3), nhãn "khoán" chỉ đúng cho năm 2025.
export type TaxMethod =
  | 'khoan'             // Tỷ lệ % × (Doanh thu − ngưỡng)
  | 'income';           // (Doanh thu − Chi phí) × 15%/17%/20%

export interface HouseholdBusiness {
  id: string;
  name: string;
  category: BusinessCategory;
  monthlyRevenue: number;
  monthlyExpenses: number; // Chi phí hàng tháng (cho phương pháp thu nhập)
  operatingMonths: number; // Số tháng hoạt động trong năm (1-12)
  hasBusinessLicense: boolean;
  notes?: string;
  vatReduced?: boolean; // Được giảm 20% tỷ lệ GTGT (mặc định: mọi nhóm trừ 'other')
  mealExempt?: boolean; // Suất ăn cho cơ sở giáo dục, khám chữa bệnh (miễn TNCN từ 2027)
}

export interface HouseholdBusinessTaxInput {
  businesses: HouseholdBusiness[];
  year: BusinessTaxYear;
  taxMethod: TaxMethod; // Phương pháp người nộp thuế chọn (chỉ áp dụng từ 2026)
}

export interface BusinessTaxResult {
  id: string;
  name: string;
  category: BusinessCategory;
  annualRevenue: number;
  annualExpenses: number;
  taxableIncome: number; // Doanh thu tính thuế (tỷ lệ) hoặc thu nhập tính thuế (thu nhập)
  isAboveThreshold: boolean;
  threshold: number;
  thresholdDeduction: number; // Phần ngưỡng được trừ cho hoạt động này
  taxMethod: TaxMethod; // Phương pháp thực tế áp dụng
  taxRate: number; // %
  vatRate: number; // %
  totalTaxRate: number; // %
  pitBeforeReduction: number;
  pitReduction: number; // Giảm 30% (NĐ 398/2026)
  pitAmount: number;    // Số phải nộp sau giảm
  vatAmount: number;
  totalTax: number;
  netIncome: number;
  recommendation: string;
}

export interface HouseholdBusinessTaxResult {
  businesses: BusinessTaxResult[];
  summary: {
    totalAnnualRevenue: number;
    totalAnnualExpenses: number;
    totalTaxableIncome: number;
    totalPITBeforeReduction: number;
    totalPITReduction: number;
    totalPIT: number; // Sau giảm
    totalVAT: number;
    totalTax: number;
    totalNetIncome: number;
    threshold: number;
    thresholdUsed: number; // Tổng ngưỡng đã trừ (tối đa bằng ngưỡng)
    year: number;
    taxMethod: TaxMethod; // Method actually applied (from 2027, revenue above 10 tỷ always means 'income')
  };
}

// Ngưỡng doanh thu năm không phải nộp TNCN, GTGT
export const REVENUE_THRESHOLDS = {
  2025: 100_000_000,
  2026: 1_000_000_000, // Luật 09/2026/QH16 + NĐ 141/2026/NĐ-CP, từ kỳ tính thuế 2026
};

// Chỉ được chọn phương pháp tỷ lệ khi doanh thu năm không quá mức này
// (Luật Điều 7.3: 3 tỷ; Luật 33/2026/QH16: 10 tỷ từ kỳ tính thuế 2027)
export function getPercentageMethodMaxRevenue(year: number): number {
  return year >= 2027 ? 10_000_000_000 : 3_000_000_000;
}

/** From 2027 actual revenue above the limit forces the income method (Luật 33/2026) */
export function isIncomeMethodForced(year: number, totalRevenue: number): boolean {
  return year >= 2027 && totalRevenue > getPercentageMethodMaxRevenue(year);
}

// Giảm 30% thuế TNCN kinh doanh, cho thuê của cá nhân cư trú (NQ 43/2026/QH16, NĐ 398/2026/NĐ-CP)
export const BUSINESS_PIT_REDUCTION = { rate: 0.3, years: [2026, 2027], maxRevenue: 10_000_000_000 };

/** Tỷ lệ giảm thuế TNCN theo năm và TỔNG doanh thu mọi hoạt động kinh doanh trong năm */
export function getBusinessPitReductionRate(year: number, totalRevenue: number): number {
  const { rate, years, maxRevenue } = BUSINESS_PIT_REDUCTION;
  return years.includes(year) && totalRevenue <= maxRevenue ? rate : 0;
}

// Tỷ lệ TNCN trên doanh thu (Luật 109/2025 Điều 7.3)
export const PIT_RATES: Record<BusinessCategory, number> = {
  distribution: 0.005,
  services: 0.02,
  rental_agency: 0.05,
  production: 0.015,
  digital_content: 0.05,
  other: 0.01,
};

// Năm 2025 (thuế khoán, TT 40/2021): chưa có nhóm nội dung số riêng, thuộc nhóm dịch vụ 2%
export const PIT_RATES_2025: Record<BusinessCategory, number> = { ...PIT_RATES, digital_content: 0.02 };

// Tỷ lệ GTGT trên doanh thu (Luật Thuế GTGT Điều 12.2.b)
export const VAT_RATES: Record<BusinessCategory, number> = {
  distribution: 0.01,
  services: 0.05,
  rental_agency: 0.05,
  production: 0.03,
  digital_content: 0.05,
  other: 0.02,
};

// Phương pháp thu nhập: thuế suất theo doanh thu năm (Luật Điều 7.2)
// Mốc 3 tỷ ở đây độc lập với getPercentageMethodMaxRevenue, không đổi năm 2027
export const INCOME_TAX_BRACKETS_2026 = [
  { min: REVENUE_THRESHOLDS[2026], max: 3_000_000_000, rate: 0.15 },
  { min: 3_000_000_000, max: 50_000_000_000, rate: 0.17 },
  { min: 50_000_000_000, max: Infinity, rate: 0.20 },
];

/** "1 tỷ", "3 tỷ", "50 tỷ" */
export const formatTy = (amount: number) => `${(amount / 1e9).toLocaleString('vi-VN')} tỷ`;

/** 0.005 -> "0,5%" (tránh lỗi số thực như 17.000000000000004%) */
export const formatRate = (rate: number) =>
  `${(rate * 100).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%`;

export function getTaxMethodLabel(method: TaxMethod, year: number): string {
  return method === 'income'
    ? 'Phương pháp thu nhập (% lợi nhuận)'
    : 'Tỷ lệ % trên doanh thu';
}

export function getTaxMethodDescription(method: TaxMethod, year: number): string {
  const max = formatTy(getPercentageMethodMaxRevenue(year));
  const range = `${formatTy(REVENUE_THRESHOLDS[2026])} đến ${max}`;
  return method === 'income'
    ? `TNCN = (Doanh thu − Chi phí) × ${INCOME_TAX_BRACKETS_2026.map((b) => formatRate(b.rate)).join('/')} theo doanh thu năm. ${year === 2026 ? `Bắt buộc với hộ thuộc diện doanh thu trên ${max} ngay từ đầu năm` : `Bắt buộc khi doanh thu năm trên ${max}`}; cần hóa đơn, chứng từ chi phí hợp lệ.`
    : `TNCN = (Doanh thu − ${formatTy(REVENUE_THRESHOLDS[2026])}) × tỷ lệ ngành (0,5%–5%). ${year === 2026 ? `Được chọn khi doanh thu năm trên ${range}; đã chọn từ đầu năm 2026 thì giữ đến hết năm dù doanh thu thực tế vượt ${max}` : `Chỉ được chọn khi doanh thu năm trên ${range}`}; không cần chứng từ chi phí.`;
}

export const BUSINESS_CATEGORY_LABELS: Record<BusinessCategory, string> = {
  distribution: 'Phân phối, cung cấp hàng hóa',
  services: 'Dịch vụ, xây dựng không bao thầu nguyên vật liệu',
  rental_agency: 'Cho thuê tài sản khác (xe, máy móc), đại lý bảo hiểm, xổ số, đa cấp',
  production: 'Sản xuất, vận tải, dịch vụ gắn với hàng hóa, xây dựng có bao thầu NVL',
  digital_content: 'Nội dung số (giải trí, trò chơi, phim, ảnh, nhạc số, quảng cáo số)',
  other: 'Hoạt động kinh doanh khác',
};

export const BUSINESS_CATEGORY_DESCRIPTIONS: Record<BusinessCategory, string> = {
  distribution: 'Bán buôn, bán lẻ hàng hóa: cửa hàng tạp hóa, shop online, bán hàng trên sàn TMĐT.',
  services: 'Lưu trú (homestay, nhà nghỉ), cắt tóc, giặt là, sửa chữa máy tính và đồ gia dụng, tư vấn, thiết kế, môi giới, đấu giá, hoa hồng đại lý, quảng cáo (không phải quảng cáo số), karaoke, internet; xây dựng không bao thầu nguyên vật liệu.',
  rental_agency: 'Cho thuê phương tiện, máy móc thiết bị không kèm người điều khiển, tài sản khác không kèm dịch vụ; làm đại lý bảo hiểm, xổ số, bán hàng đa cấp. Cho thuê nhà, đất: dùng tab Cho thuê bất động sản (không được chọn phương pháp thu nhập).',
  production: 'Sản xuất, gia công, chế biến; vận tải hàng hóa, hành khách (xe công nghệ, giao hàng); dịch vụ ăn uống; sửa chữa ô tô, xe máy, máy móc; xây dựng có bao thầu nguyên vật liệu.',
  digital_content: 'Cung cấp sản phẩm, dịch vụ nội dung thông tin số: giải trí, trò chơi điện tử, phim số, ảnh số, nhạc số, quảng cáo số (kênh YouTube, TikTok...).',
  other: 'Sản xuất sản phẩm, cung cấp dịch vụ chịu thuế suất GTGT 5% và hoạt động chưa được liệt kê ở các nhóm trên.',
};

/**
 * Tỷ lệ GTGT trên doanh thu sau khi giảm 20% (nếu được). Mặc định mọi nhóm trừ 'other' được giảm.
 * Năm 2025 giữ nguyên: hộ khoán không xuất hóa đơn nên không tự được giảm.
 */
export function getDirectVatRate(category: BusinessCategory, year: number, vatReduced = category !== 'other'): number {
  if (!vatReduced || year < 2026 || !isVATReductionPeriod(new Date(year, 0, 1))) return VAT_RATES[category];
  // Làm tròn 4 chữ số để 5% giảm còn đúng 0.04, không phải 0.04000000000000001
  return Math.round(VAT_RATES[category] * (1 - DIRECT_RATE_REDUCTION) * 10_000) / 10_000;
}

export function getRevenueThreshold(year: number): number {
  return year >= 2026 ? REVENUE_THRESHOLDS[2026] : REVENUE_THRESHOLDS[2025];
}

/** Thuế suất phương pháp thu nhập theo doanh thu năm (0 nếu chưa vượt ngưỡng) */
export function getIncomeTaxRate2026(annualRevenue: number): number {
  return INCOME_TAX_BRACKETS_2026.find((b) => annualRevenue > b.min && annualRevenue <= b.max)?.rate ?? 0;
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
}

/**
 * Phân bổ mức trừ ngưỡng cho nhiều ngành (NĐ 68/2026 Điều 4.3, 4.4): trừ vào ngành có
 * tỷ lệ cao nhất trước (phương án có lợi nhất), phần chưa trừ hết trừ tiếp vào ngành khác.
 * Trả về mức trừ theo đúng thứ tự đầu vào; tổng ≤ threshold.
 */
export function allocateThreshold(lines: { revenue: number; rate: number }[], threshold: number): number[] {
  const deductions = lines.map(() => 0);
  let left = threshold;
  const order = lines.map((_, i) => i).sort((a, b) => lines[b].rate - lines[a].rate);
  for (const i of order) {
    deductions[i] = Math.max(0, Math.min(left, lines[i].revenue));
    left -= deductions[i];
  }
  return deductions;
}

export interface BusinessLine {
  category: BusinessCategory;
  revenue: number;   // Doanh thu năm
  expenses?: number; // Chi phí năm (phương pháp thu nhập)
  vatReduced?: boolean; // Mặc định: category !== 'other'
  mealExempt?: boolean; // Miễn TNCN từ 2027
}

export interface BusinessLineTax {
  thresholdDeduction: number;
  taxableBase: number;
  pitRate: number;
  pitBeforeReduction: number;
  pitReduction: number;
  pit: number; // Số phải nộp sau giảm
  vatRate: number; // Sau giảm 20% (nếu có)
  vat: number;
}

export interface BusinessLinesTaxResult {
  method: TaxMethod; // Phương pháp thực tế áp dụng
  isAboveThreshold: boolean;
  threshold: number;
  lines: BusinessLineTax[];
  pitBeforeReduction: number;
  pitReduction: number;
  pit: number;
  vat: number;
}

/**
 * TNCN + GTGT cho toàn bộ hoạt động kinh doanh của một cá nhân trong năm.
 * Ngưỡng, phương pháp, thuế suất phương pháp thu nhập xét trên TỔNG doanh thu.
 * Phương pháp thu nhập tính trên tổng (DT − CP) của mọi hoạt động: lỗ hoạt động này
 * bù lãi hoạt động khác (diễn giải Luật 109/2025 Điều 7.2.a); phần thuế được chia cho
 * từng hoạt động theo tỷ trọng lợi nhuận dương để hiển thị.
 */
export function calculateBusinessLinesTax(
  lines: BusinessLine[],
  year: number,
  method: TaxMethod
): BusinessLinesTaxResult {
  const threshold = getRevenueThreshold(year);
  const total = lines.reduce((sum, l) => sum + l.revenue, 0);
  const isAboveThreshold = total > threshold;
  const is2026 = year >= 2026;
  // 2026: a household that chose the percentage method at the start of the year keeps it for the whole year even if
  // actual revenue ends above 3 tỷ; it switches from the next year (NĐ 68/2026 Điều 4.5.d, CV 9929/CT-QLNT 24/12/2026)
  const effective: TaxMethod = !is2026 ? 'khoan' : isIncomeMethodForced(year, total) ? 'income' : method;
  // Suất ăn cho trường học, cơ sở y tế: miễn TNCN từ 2027, doanh thu vẫn tính vào tổng
  const exempt = lines.map((l) => year >= 2027 && !!l.mealExempt);

  let deductions = lines.map(() => 0);
  let bases = lines.map(() => 0);
  let rates = lines.map(() => 0);

  if (isAboveThreshold && !is2026) {
    // 2025: thuế khoán trên toàn bộ doanh thu
    bases = lines.map((l) => l.revenue);
    rates = lines.map((l) => PIT_RATES_2025[l.category]);
  } else if (isAboveThreshold && effective === 'khoan') {
    // Hoạt động miễn thuế có tỷ lệ 0 nên được trừ ngưỡng sau cùng
    rates = lines.map((l, i) => (exempt[i] ? 0 : PIT_RATES[l.category]));
    deductions = allocateThreshold(lines.map((l, i) => ({ revenue: l.revenue, rate: rates[i] })), threshold);
    bases = lines.map((l, i) => (exempt[i] ? 0 : l.revenue - deductions[i]));
  } else if (isAboveThreshold) {
    const rate = getIncomeTaxRate2026(total);
    // Lãi, lỗ của hoạt động miễn thuế không vào thu nhập tính thuế
    const nets = lines.map((l, i) => (exempt[i] ? 0 : l.revenue - (l.expenses ?? 0)));
    const profits = nets.map((n) => Math.max(0, n));
    const positive = profits.reduce((a, b) => a + b, 0);
    const taxable = Math.max(0, nets.reduce((a, b) => a + b, 0));
    const k = positive > 0 ? taxable / positive : 0;
    bases = profits.map((p) => p * k);
    rates = lines.map((_, i) => (exempt[i] ? 0 : rate));
  }

  const reductionRate = getBusinessPitReductionRate(year, total);

  const result = lines.map((l, i) => {
    const vatRate = isAboveThreshold ? getDirectVatRate(l.category, year, l.vatReduced) : 0;
    const pitBeforeReduction = Math.round(bases[i] * rates[i]);
    const pitReduction = Math.round(pitBeforeReduction * reductionRate);
    return {
      thresholdDeduction: deductions[i],
      taxableBase: bases[i],
      pitRate: rates[i],
      pitBeforeReduction,
      pitReduction,
      pit: pitBeforeReduction - pitReduction,
      vatRate,
      vat: Math.round(l.revenue * vatRate),
    };
  });

  return {
    method: effective,
    isAboveThreshold,
    threshold,
    lines: result,
    pitBeforeReduction: result.reduce((sum, r) => sum + r.pitBeforeReduction, 0),
    pitReduction: result.reduce((sum, r) => sum + r.pitReduction, 0),
    pit: result.reduce((sum, r) => sum + r.pit, 0),
    vat: result.reduce((sum, r) => sum + r.vat, 0),
  };
}

function getRecommendation(business: HouseholdBusiness, tax: BusinessLinesTaxResult, year: number): string {
  if (!tax.isAboveThreshold) {
    return year >= 2026
      ? `Tổng doanh thu từ ${formatTy(tax.threshold)} trở xuống: không nộp TNCN, GTGT; vẫn phải thông báo doanh thu (Mẫu 01/TKN-CNKD) chậm nhất ngày 31/01 năm sau`
      : `Tổng doanh thu từ ${formatCurrency(tax.threshold)} trở xuống: không nộp TNCN, GTGT`;
  }
  let text = year < 2026
    ? 'Thuế khoán tính trên toàn bộ doanh thu (quy định năm 2025)'
    : tax.method === 'income'
      ? 'Phương pháp thu nhập: lưu giữ hóa đơn, chứng từ chi phí; quyết toán TNCN chậm nhất 31/3 năm sau (Mẫu 02/CNKD-TNCN-QTT)'
      : 'Tỷ lệ % trên doanh thu: TNCN tính trên phần doanh thu sau khi trừ ngưỡng được phân bổ';
  if (!business.hasBusinessLicense) {
    text += '. Cần đăng ký kinh doanh, đăng ký thuế và kê khai theo quy định';
  }
  return text;
}

/**
 * Tính thuế hộ kinh doanh (nhiều hoạt động)
 */
export function calculateHouseholdBusinessTax(
  input: HouseholdBusinessTaxInput
): HouseholdBusinessTaxResult {
  const { businesses, year, taxMethod } = input;
  const annual = businesses.map((b) => ({
    revenue: b.monthlyRevenue * b.operatingMonths,
    expenses: b.monthlyExpenses * b.operatingMonths,
  }));
  const tax = calculateBusinessLinesTax(
    businesses.map((b, i) => ({ category: b.category, vatReduced: b.vatReduced, mealExempt: b.mealExempt, ...annual[i] })),
    year,
    taxMethod
  );

  const businessResults: BusinessTaxResult[] = businesses.map((b, i) => {
    const t = tax.lines[i];
    const totalTax = t.pit + t.vat;
    return {
      id: b.id,
      name: b.name,
      category: b.category,
      annualRevenue: annual[i].revenue,
      annualExpenses: annual[i].expenses,
      taxableIncome: t.taxableBase,
      isAboveThreshold: tax.isAboveThreshold,
      threshold: tax.threshold,
      thresholdDeduction: t.thresholdDeduction,
      taxMethod: tax.method,
      taxRate: t.pitRate * 100,
      vatRate: t.vatRate * 100,
      totalTaxRate: (t.pitRate + t.vatRate) * 100,
      pitBeforeReduction: t.pitBeforeReduction,
      pitReduction: t.pitReduction,
      pitAmount: t.pit,
      vatAmount: t.vat,
      totalTax,
      netIncome: annual[i].revenue - annual[i].expenses - totalTax,
      recommendation: getRecommendation(b, tax, year),
    };
  });

  const sum = (pick: (r: BusinessTaxResult) => number) => businessResults.reduce((s, r) => s + pick(r), 0);

  return {
    businesses: businessResults,
    summary: {
      totalAnnualRevenue: sum((r) => r.annualRevenue),
      totalAnnualExpenses: sum((r) => r.annualExpenses),
      totalTaxableIncome: sum((r) => r.taxableIncome),
      totalPITBeforeReduction: tax.pitBeforeReduction,
      totalPITReduction: tax.pitReduction,
      totalPIT: tax.pit,
      totalVAT: tax.vat,
      totalTax: tax.pit + tax.vat,
      totalNetIncome: sum((r) => r.netIncome),
      threshold: tax.threshold,
      thresholdUsed: sum((r) => r.thresholdDeduction),
      year,
      taxMethod: tax.method,
    },
  };
}

export function createEmptyBusiness(): HouseholdBusiness {
  return {
    id: generateId(),
    name: '',
    category: 'distribution',
    monthlyRevenue: 0,
    monthlyExpenses: 0,
    operatingMonths: 12,
    hasBusinessLicense: false,
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

// Ví dụ theo Phụ lục NĐ 253/2026 (ăn uống thuộc nhóm 1,5%; lưu trú, môi giới, quảng cáo thuộc nhóm 2%)
export const COMMON_BUSINESS_EXAMPLES = [
  { category: 'distribution' as BusinessCategory, examples: ['Cửa hàng tạp hóa', 'Shop quần áo online', 'Bán hàng trên sàn TMĐT'] },
  { category: 'services' as BusinessCategory, examples: ['Homestay, nhà nghỉ', 'Tiệm cắt tóc', 'Môi giới, hoa hồng đại lý', 'Tư vấn, thiết kế'] },
  { category: 'rental_agency' as BusinessCategory, examples: ['Cho thuê xe tự lái', 'Đại lý bảo hiểm, xổ số', 'Bán hàng đa cấp'] },
  { category: 'production' as BusinessCategory, examples: ['Quán ăn, quán cà phê', 'Xe công nghệ (Grab, Be)', 'Shipper giao hàng', 'Xưởng may gia công'] },
  { category: 'digital_content' as BusinessCategory, examples: ['Kênh YouTube, TikTok', 'Bán nhạc, ảnh số', 'Trò chơi điện tử'] },
  { category: 'other' as BusinessCategory, examples: ['Dịch vụ chịu thuế suất GTGT 5%', 'Hoạt động chưa liệt kê ở nhóm khác'] },
];

export function getMonthlyThreshold(year: number): number {
  return Math.round(getRevenueThreshold(year) / 12);
}

/**
 * So sánh 2 phương pháp (từ 2026). Không trả chênh lệch cho phương án không hợp lệ:
 * Từ 2027, DT trên 10 tỷ thì khoanResult = null. Kỳ 2026 trên 3 tỷ vẫn trả cả hai, kèm điều kiện.
 */
export function compareTaxMethods(businesses: HouseholdBusiness[], year: BusinessTaxYear): {
  khoanResult: HouseholdBusinessTaxResult | null;
  incomeResult: HouseholdBusinessTaxResult;
  recommendedMethod: TaxMethod;
  savings: number;
  explanation: string;
} {
  const incomeResult = calculateHouseholdBusinessTax({ businesses, year, taxMethod: 'income' });
  const { totalAnnualRevenue: total, threshold } = incomeResult.summary;

  const max = getPercentageMethodMaxRevenue(year);
  if (isIncomeMethodForced(year, total)) {
    return {
      khoanResult: null,
      incomeResult,
      recommendedMethod: 'income',
      savings: 0,
      explanation: `Doanh thu trên ${formatTy(max)}: bắt buộc phương pháp thu nhập, không được chọn tỷ lệ % trên doanh thu.`,
    };
  }

  const khoanResult = calculateHouseholdBusinessTax({ businesses, year, taxMethod: 'khoan' });
  if (total <= threshold) {
    return {
      khoanResult,
      incomeResult,
      recommendedMethod: 'khoan',
      savings: 0,
      explanation: `Doanh thu từ ${formatTy(threshold)} trở xuống: không nộp TNCN, GTGT.`,
    };
  }

  const khoanTax = khoanResult.summary.totalTax;
  const incomeTax = incomeResult.summary.totalTax;
  const savings = Math.abs(khoanTax - incomeTax);
  if (total > max) {
    return {
      khoanResult,
      incomeResult,
      recommendedMethod: khoanTax <= incomeTax ? 'khoan' : 'income',
      savings,
      explanation: `Doanh thu năm ${year} trên ${formatTy(max)}: hộ đã chọn tỷ lệ % từ đầu năm được giữ tỷ lệ % đến hết năm ${year} (NĐ 68/2026 Điều 4.5.d; Công văn 9929/CT-QLNT ngày 24/12/2026). Hộ thuộc diện doanh thu trên ${formatTy(max)} ngay từ đầu năm không được chọn tỷ lệ %, phải tính theo phương pháp thu nhập (Điều 4.5.b).`,
    };
  }
  return khoanTax <= incomeTax
    ? {
        khoanResult,
        incomeResult,
        recommendedMethod: 'khoan',
        savings,
        explanation: `Tỷ lệ % trên doanh thu có lợi hơn ${formatCurrency(savings)}; không cần chứng từ chi phí.`,
      }
    : {
        khoanResult,
        incomeResult,
        recommendedMethod: 'income',
        savings,
        explanation: `Phương pháp thu nhập có lợi hơn ${formatCurrency(savings)}; cần hóa đơn, chứng từ chi phí hợp lệ và áp dụng ổn định 2 năm liên tục (NĐ 68/2026 Điều 4.5.d).`,
      };
}
