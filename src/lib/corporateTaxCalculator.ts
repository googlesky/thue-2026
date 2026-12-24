/**
 * Thuế thu nhập doanh nghiệp (TNDN)
 *
 * Căn cứ pháp lý:
 * - Luật Thuế TNDN 67/2025/QH15, sửa đổi bởi Luật 33/2026/QH16
 * - Nghị định 320/2025/NĐ-CP (tỷ lệ % trên doanh thu: Điều 12.4); Nghị định 141/2026/NĐ-CP (ngưỡng 1 tỷ)
 * - Giảm 30% kỳ 2026, 2027: Nghị quyết 43/2026/QH16, Nghị định 398/2026/NĐ-CP
 * - Doanh nghiệp nhỏ và vừa miễn 3 năm: Nghị quyết 198/2025/QH15 Điều 10.4; từ 2027 theo Luật 33/2026/QH16
 */

// ===== TYPES, DỮ LIỆU =====

export type CorporateCategory = 'distribution' | 'production' | 'services' | 'leasing' | 'digital' | 'other';

export const CORPORATE_CATEGORY_LABELS: Record<CorporateCategory, string> = {
  distribution: 'Phân phối, cung cấp hàng hóa',
  production: 'Sản xuất, vận tải, xây dựng có bao thầu vật liệu',
  services: 'Dịch vụ, xây dựng không bao thầu vật liệu',
  leasing: 'Cho thuê tài sản, đại lý bảo hiểm, xổ số, đa cấp',
  digital: 'Nội dung thông tin số',
  other: 'Hoạt động khác',
};

export const CORPORATE_REVENUE_RATES: Record<CorporateCategory, number> = {
  distribution: 0.003,
  production: 0.012,
  services: 0.015,
  leasing: 0.04,
  digital: 0.04,
  other: 0.005,
};

export const CORPORATE_EXEMPT_REVENUE = 1_000_000_000;
// Bậc thuế suất theo doanh thu kỳ trước liền kề
export const CORPORATE_RATE_TIERS = [
  { maxRevenue: 3_000_000_000, rate: 0.15 },
  { maxRevenue: 50_000_000_000, rate: 0.17 },
  { maxRevenue: Infinity, rate: 0.2 },
] as const;
export const PERCENTAGE_METHOD_LIMIT_2026 = 3_000_000_000;
export const PERCENTAGE_METHOD_LIMIT_2027 = 10_000_000_000;
export const CORPORATE_REDUCTION = { rate: 0.3, years: [2026, 2027], maxRevenue: 10_000_000_000 };

export type CorporateMethod = 'income' | 'percentage';

export const CORPORATE_METHOD_LABELS: Record<CorporateMethod, string> = {
  income: 'Theo thu nhập (doanh thu trừ chi phí)',
  percentage: 'Theo tỷ lệ % trên doanh thu',
};

/**
 * Công ty con hoặc liên kết với doanh nghiệp không đủ điều kiện thì mất ưu đãi tương ứng:
 * trên 1 tỷ → mất miễn thuế (NĐ 141/2026); trên 50 tỷ → mất cả thuế suất 15%, 17% (Luật 67/2025 Điều 12.4)
 */
export type CorporateLink = 'none' | 'over1b' | 'over50b';

export const CORPORATE_LINK_LABELS: Record<CorporateLink, string> = {
  none: 'Không có',
  over1b: 'Có, doanh thu bên kia trên 1 tỷ',
  over50b: 'Có, doanh thu bên kia trên 50 tỷ',
};

export interface CorporateTaxInput {
  year: number;
  revenue: number;
  expenses: number;
  priorRevenue?: number; // doanh thu kỳ trước liền kề; bỏ trống hoặc 0 (doanh nghiệp mới): lấy doanh thu năm nay
  category: CorporateCategory;
  method: CorporateMethod;
  costsUndetermined?: boolean;
  link?: CorporateLink;
  smeExemption?: boolean; // trong 3 năm đầu kể từ khi được cấp đăng ký doanh nghiệp
}

export interface CorporateTaxResult {
  method: CorporateMethod; // phương pháp thực tế được dùng để tính
  percentageAllowed: boolean;
  percentageNote: string;
  rate: number;
  taxBase: number;
  taxBeforeReduction: number;
  reduction: number;
  tax: number;
  exemptReason?: string;
  netProfit: number;
}

// ===== HÀM =====

const money = (v: number | undefined) => (Number.isFinite(v) && (v as number) > 0 ? (v as number) : 0);

export function calculateCorporateTax({
  year,
  revenue,
  expenses,
  priorRevenue,
  category,
  method,
  costsUndetermined = false,
  link = 'none',
  smeExemption = false,
}: CorporateTaxInput): CorporateTaxResult {
  const current = money(revenue);
  const cost = money(expenses);
  const reference = money(priorRevenue) || current;

  const percentageAllowed = year >= 2027
    ? reference <= PERCENTAGE_METHOD_LIMIT_2027
    : reference <= PERCENTAGE_METHOD_LIMIT_2026 && costsUndetermined;
  const percentageNote = year >= 2027
    ? percentageAllowed
      ? 'Được tự chọn phương pháp. Mức tỷ lệ tạm theo Nghị định 320/2025/NĐ-CP, chờ nghị định sửa đổi.'
      : 'Doanh thu kỳ trước trên 10 tỷ đồng: bắt buộc tính theo thu nhập.'
    : percentageAllowed
      ? 'Được tính theo tỷ lệ % vì doanh thu kỳ trước đến 3 tỷ đồng và không xác định được chi phí.'
      : 'Kỳ 2026 chỉ được tính theo tỷ lệ % khi doanh thu kỳ trước đến 3 tỷ đồng và không xác định được chi phí.';

  const used: CorporateMethod = method === 'percentage' && percentageAllowed ? 'percentage' : 'income';
  const rate = used === 'percentage'
    ? CORPORATE_REVENUE_RATES[category]
    : link === 'over50b'
      ? 0.2
      : CORPORATE_RATE_TIERS.find((t) => reference <= t.maxRevenue)!.rate;
  const taxBase = used === 'percentage' ? current : Math.max(0, current - cost);

  // Mức 1 tỷ xét theo kỳ trước liền kề như các mức 3, 10, 50 tỷ (khoản 15 Điều 4 NĐ 320/2025, bổ sung bởi NĐ 141/2026)
  const exemptReason = year >= 2026 && link === 'none' && reference <= CORPORATE_EXEMPT_REVENUE
    ? 'Doanh thu kỳ trước từ 1 tỷ đồng trở xuống: được miễn thuế.'
    : smeExemption
      ? 'Doanh nghiệp nhỏ và vừa: miễn thuế 3 năm kể từ khi được cấp đăng ký doanh nghiệp lần đầu.'
      : undefined;

  const taxBeforeReduction = exemptReason ? 0 : Math.round(taxBase * rate);
  const reducible = CORPORATE_REDUCTION.years.includes(year) && current <= CORPORATE_REDUCTION.maxRevenue;
  const reduction = reducible ? Math.round(taxBeforeReduction * CORPORATE_REDUCTION.rate) : 0;
  const tax = taxBeforeReduction - reduction;

  return {
    method: used,
    percentageAllowed,
    percentageNote,
    rate,
    taxBase,
    taxBeforeReduction,
    reduction,
    tax,
    exemptReason,
    netProfit: current - cost - tax,
  };
}

/**
 * So sánh hai phương pháp. `percentage` là null khi không được phép áp dụng;
 * `incomeApplies` sai khi không xác định được chi phí mà được tính theo tỷ lệ % (kỳ 2026 bắt buộc có cờ này);
 * `best` là phương pháp có thuế thấp hơn trong số áp dụng được (bằng nhau: theo thu nhập).
 */
export function compareCorporateMethods(input: Omit<CorporateTaxInput, 'method'>): {
  income: CorporateTaxResult;
  percentage: CorporateTaxResult | null;
  incomeApplies: boolean;
  best: CorporateMethod;
} {
  const income = calculateCorporateTax({ ...input, method: 'income' });
  const percentage = income.percentageAllowed ? calculateCorporateTax({ ...input, method: 'percentage' }) : null;
  const incomeApplies = !(percentage && input.costsUndetermined);
  return { income, percentage, incomeApplies, best: percentage && (!incomeApplies || percentage.tax < income.tax) ? 'percentage' : 'income' };
}
