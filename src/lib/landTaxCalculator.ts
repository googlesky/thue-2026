/**
 * Thuế sử dụng đất phi nông nghiệp
 *
 * Căn cứ pháp lý: Luật Thuế sử dụng đất phi nông nghiệp (văn bản hợp nhất 190/VBHN-VPQH ngày 21/12/2026).
 * Thuế = diện tích tính thuế × giá đất theo bảng giá đất × thuế suất.
 * Giá đất năm 2027 theo chu kỳ ổn định trước; từ 01/01/2028 theo bảng giá đất mới.
 */

// ===== TYPES, DỮ LIỆU =====

export type LandKind = 'residential' | 'apartment' | 'business' | 'misuse' | 'encroached' | 'abandoned';

export const LAND_KIND_LABELS: Record<LandKind, string> = {
  residential: 'Đất ở',
  apartment: 'Chung cư, nhà nhiều hộ',
  business: 'Đất sản xuất, kinh doanh phi nông nghiệp',
  misuse: 'Đất sử dụng sai mục đích',
  encroached: 'Đất lấn chiếm',
  abandoned: 'Đất bỏ hoang',
};

export type LandRelief = 'none' | 'half' | 'exempt';

export const LAND_RELIEF_LABELS: Record<LandRelief, string> = {
  none: 'Không miễn, giảm',
  half: 'Giảm 50%',
  exempt: 'Miễn thuế',
};

const RELIEF_FACTOR: Record<LandRelief, number> = { none: 0, half: 0.5, exempt: 1 };

// Đất ở lũy tiến: trong hạn mức; vượt không quá 3 lần hạn mức; vượt trên 3 lần hạn mức
export const RESIDENTIAL_LAND_RATES = [0.0003, 0.0007, 0.0015] as const;

export const LAND_MIN_TAX = 50_000; // hộ gia đình, cá nhân có tổng thuế năm từ mức này trở xuống: miễn
export const ABANDONED_NEW_RATE_DATE = new Date(2027, 6, 1);

export interface LandTaxInput {
  kind: LandKind;
  area: number; // m²; chung cư: diện tích căn hộ
  pricePerM2: number;
  quota: number; // hạn mức đất ở (m²), chỉ dùng cho đất ở
  allocation?: { landArea: number; totalFloorArea: number; basementArea: number }; // chỉ chung cư
  relief: LandRelief;
  organization?: boolean; // chủ đất là tổ chức: không được miễn khoản đến 50.000 đ
  date: Date;
}

export interface LandTaxTier {
  area: number;
  rate: number;
  tax: number;
}

export interface LandTaxResult {
  taxableArea: number;
  tiers: LandTaxTier[];
  taxBeforeRelief: number;
  relief: number;
  tax: number;
  belowMinimum: boolean;
}

// ===== HÀM =====

const money = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);

const flatRate = (kind: Exclude<LandKind, 'residential'>, date: Date): number => {
  if (kind === 'misuse') return 0.0015;
  if (kind === 'encroached') return 0.002;
  if (kind === 'abandoned') return date < ABANDONED_NEW_RATE_DATE ? 0.0015 : 0.002;
  return 0.0003; // chung cư, đất sản xuất kinh doanh
};

export function calculateLandTax({ kind, area, pricePerM2, quota, allocation, relief, organization, date }: LandTaxInput): LandTaxResult {
  let taxableArea = money(area);
  if (kind === 'apartment') {
    // Hệ số phân bổ = đất xây dựng / (tổng diện tích sàn các hộ + 50% diện tích hầm)
    const floor = money(allocation?.totalFloorArea ?? 0) + 0.5 * money(allocation?.basementArea ?? 0);
    taxableArea = floor > 0 ? (taxableArea * money(allocation?.landArea ?? 0)) / floor : 0;
  }

  let parts: [number, number][]; // [diện tích, thuế suất]
  if (kind === 'residential') {
    const q = money(quota);
    const first = Math.min(taxableArea, q);
    const second = Math.min(taxableArea - first, 3 * q);
    parts = [first, second, taxableArea - first - second].map((a, i) => [a, RESIDENTIAL_LAND_RATES[i]]);
  } else {
    parts = [[taxableArea, flatRate(kind, date)]];
  }

  const price = money(pricePerM2);
  const tiers = parts.map(([a, rate]) => ({ area: a, rate, tax: Math.round(a * price * rate) }));
  const taxBeforeRelief = tiers.reduce((sum, t) => sum + t.tax, 0);
  // Đất ở: miễn, giảm chỉ tính trên phần trong hạn mức
  const reliefBase = kind === 'residential' ? tiers[0].tax : taxBeforeRelief;
  const reliefAmount = Math.round(reliefBase * RELIEF_FACTOR[relief]);
  const due = taxBeforeRelief - reliefAmount;
  const belowMinimum = due <= (organization ? 0 : LAND_MIN_TAX);

  return { taxableArea, tiers, taxBeforeRelief, relief: reliefAmount, tax: belowMinimum ? 0 : due, belowMinimum };
}

/**
 * Thuế năm 2027 (giá đất chu kỳ cũ) và 2028 (bảng giá đất mới), lấy mức thuế suất cuối mỗi năm
 */
export function compareLandPrices({ currentPrice, newPrice, ...input }: Omit<LandTaxInput, 'pricePerM2' | 'date'> & {
  currentPrice: number;
  newPrice: number;
}): { year2027: LandTaxResult; year2028: LandTaxResult; difference: number } {
  const year2027 = calculateLandTax({ ...input, pricePerM2: currentPrice, date: new Date(2027, 11, 31) });
  const year2028 = calculateLandTax({ ...input, pricePerM2: newPrice, date: new Date(2028, 11, 31) });
  return { year2027, year2028, difference: year2028.tax - year2027.tax };
}
