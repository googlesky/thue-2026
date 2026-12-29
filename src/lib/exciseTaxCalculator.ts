/**
 * Thuế tiêu thụ đặc biệt (TTĐB)
 *
 * Căn cứ pháp lý:
 * - Luật Thuế TTĐB 66/2025/QH15 Điều 8, sửa đổi bởi Luật 09/2026/QH16 Điều 4
 * - Xăng 0% từ 01/11/2026 đến hết 31/3/2027: Nghị quyết 45/2026/NQ-CP Điều 1, Điều 2.1
 *
 * Công thức: TTĐB = giá tính thuế (chưa TTĐB, chưa GTGT, chưa BVMT) × thuế suất + số lượng × mức tuyệt đối.
 */

import { calculateEnvironmentTax, getEnvironmentTaxRate, type FuelScenarioId } from '@/lib/environmentTaxCalculator';
import { VAT_RATES, VAT_REDUCTION_DATES } from '@/lib/vatCalculator';

// ===== TYPES =====

export type ExciseGroup = 'tobacco' | 'alcohol' | 'drink' | 'car' | 'vehicle' | 'fuel' | 'other' | 'service';

export interface ExciseStep {
  from: Date;
  rate: number;
  absolute?: number; // đồng trên một đơn vị `absoluteUnit`
}

export interface ExciseItem {
  id: string;
  label: string;
  group: ExciseGroup;
  unit: string;
  absoluteUnit?: string;
  electric?: boolean; // ô tô điện chạy pin: không áp hệ số hybrid, nhiên liệu sinh học
  steps: ExciseStep[];
}

export const CAR_POWERTRAIN_FACTOR = {
  petrol: 1,
  hybrid: 0.7, // xăng không quá 70% năng lượng, hoặc khí thiên nhiên
  biofuel: 0.5,
} as const;

export type CarPowertrain = keyof typeof CAR_POWERTRAIN_FACTOR;

export const CAR_POWERTRAIN_LABELS: Record<CarPowertrain, string> = {
  petrol: 'Xăng, dầu',
  hybrid: 'Hybrid, khí thiên nhiên',
  biofuel: 'Nhiên liệu sinh học',
};

export const EXCISE_GROUP_LABELS: Record<ExciseGroup, string> = {
  tobacco: 'Thuốc lá',
  alcohol: 'Rượu, bia',
  drink: 'Nước giải khát',
  car: 'Ô tô',
  vehicle: 'Mô tô, máy bay, du thuyền',
  fuel: 'Xăng',
  other: 'Hàng hóa khác',
  service: 'Dịch vụ',
};

export interface ExciseInput {
  itemId: string;
  unitPrice: number; // giá chưa TTĐB, chưa GTGT
  quantity: number;
  date: Date;
  powertrain?: CarPowertrain;
  fuelScenario?: FuelScenarioId; // draft fuel resolution; default is the enacted law
}

export interface ExciseResult {
  rate: number;
  absolute: number;
  base: number;
  adValorem: number;
  absoluteTax: number;
  excise: number;
  environment: number; // thuế bảo vệ môi trường (chỉ xăng)
  vatRate: number;
  vat: number;
  total: number;
}

export interface ExciseProjectionRow extends ExciseResult {
  year: number;
  date: Date;
  retailPrice: number; // giá bán lẻ dự kiến của một đơn vị
}

// ===== DỮ LIỆU =====

const START = new Date(2026, 0, 1);

// Mức không đổi qua các năm
const flat = (rate: number): ExciseStep[] => [{ from: START, rate }];

// Phần trăm theo từng năm 2026, 2027, ... (từ 01/01 mỗi năm)
const yearly = (percents: number[], absolutes?: number[]): ExciseStep[] =>
  percents.map((p, i) => ({ from: new Date(2026 + i, 0, 1), rate: p / 100, absolute: absolutes?.[i] }));

// Ô tô điện chạy pin: đến hết 2030 và từ 2031
const electric = (until2030: number, from2031: number): ExciseStep[] => [
  { from: START, rate: until2030 },
  { from: new Date(2031, 0, 1), rate: from2031 },
];

// Xăng: 0% từ 01/11/2026 đến hết 31/3/2027
const fuel = (rate: number): ExciseStep[] => [
  { from: START, rate },
  { from: new Date(2026, 10, 1), rate: 0 },
  { from: new Date(2027, 3, 1), rate },
];

const LARGE_ABSOLUTE = [0, 20_000, 40_000, 60_000, 80_000, 100_000];
const SIX_75 = [75, 75, 75, 75, 75, 75];
const STRONG = [65, 70, 75, 80, 85, 90];

export const EXCISE_ITEMS: ExciseItem[] = [
  { id: 'cigarette', label: 'Thuốc lá điếu (bao 20 điếu)', group: 'tobacco', unit: 'bao', absoluteUnit: 'đ/bao', steps: yearly(SIX_75, [0, 2_000, 4_000, 6_000, 8_000, 10_000]) },
  { id: 'cigar', label: 'Xì gà (20 g/điếu)', group: 'tobacco', unit: 'điếu', absoluteUnit: 'đ/điếu', steps: yearly(SIX_75, LARGE_ABSOLUTE) },
  { id: 'pipe-tobacco', label: 'Thuốc lá sợi, thuốc lào', group: 'tobacco', unit: '100 g', absoluteUnit: 'đ/100 g', steps: yearly(SIX_75, LARGE_ABSOLUTE) },

  { id: 'spirit-strong', label: 'Rượu từ 20 độ trở lên', group: 'alcohol', unit: 'chai', steps: yearly(STRONG) },
  { id: 'spirit-light', label: 'Rượu dưới 20 độ', group: 'alcohol', unit: 'chai', steps: yearly([35, 40, 45, 50, 55, 60]) },
  { id: 'beer', label: 'Bia', group: 'alcohol', unit: 'lon', steps: yearly(STRONG) },

  { id: 'soft-drink', label: 'Nước giải khát có đường trên 5 g/100 ml', group: 'drink', unit: 'chai', steps: yearly([0, 8, 10]) },

  { id: 'car-1500', label: 'Ô tô đến 9 chỗ, đến 1.500 cm³', group: 'car', unit: 'xe', steps: flat(0.35) },
  { id: 'car-2000', label: 'Ô tô đến 9 chỗ, trên 1.500 đến 2.000 cm³', group: 'car', unit: 'xe', steps: flat(0.4) },
  { id: 'car-2500', label: 'Ô tô đến 9 chỗ, trên 2.000 đến 2.500 cm³', group: 'car', unit: 'xe', steps: flat(0.5) },
  { id: 'car-3000', label: 'Ô tô đến 9 chỗ, trên 2.500 đến 3.000 cm³', group: 'car', unit: 'xe', steps: flat(0.6) },
  { id: 'car-4000', label: 'Ô tô đến 9 chỗ, trên 3.000 đến 4.000 cm³', group: 'car', unit: 'xe', steps: flat(0.9) },
  { id: 'car-5000', label: 'Ô tô đến 9 chỗ, trên 4.000 đến 5.000 cm³', group: 'car', unit: 'xe', steps: flat(1.1) },
  { id: 'car-6000', label: 'Ô tô đến 9 chỗ, trên 5.000 đến 6.000 cm³', group: 'car', unit: 'xe', steps: flat(1.3) },
  { id: 'car-over-6000', label: 'Ô tô đến 9 chỗ, trên 6.000 cm³', group: 'car', unit: 'xe', steps: flat(1.5) },
  { id: 'bus-16', label: 'Ô tô 10 đến dưới 16 chỗ', group: 'car', unit: 'xe', steps: flat(0.15) },
  { id: 'bus-24', label: 'Ô tô 16 đến dưới 24 chỗ', group: 'car', unit: 'xe', steps: flat(0.1) },
  { id: 'pickup-2500', label: 'Pick-up cabin kép, VAN đến 2.500 cm³', group: 'car', unit: 'xe', steps: yearly([15, 18, 21, 24]) },
  { id: 'pickup-3000', label: 'Pick-up cabin kép, VAN trên 2.500 đến 3.000 cm³', group: 'car', unit: 'xe', steps: yearly([20, 23, 26, 29]) },
  { id: 'pickup-over-3000', label: 'Pick-up cabin kép, VAN trên 3.000 cm³', group: 'car', unit: 'xe', steps: yearly([25, 28, 31, 34]) },
  { id: 'ev-9', label: 'Ô tô điện đến 9 chỗ', group: 'car', unit: 'xe', electric: true, steps: electric(0.03, 0.11) },
  { id: 'ev-16', label: 'Ô tô điện 10 đến dưới 16 chỗ', group: 'car', unit: 'xe', electric: true, steps: electric(0.02, 0.07) },
  { id: 'ev-24', label: 'Ô tô điện 16 đến dưới 24 chỗ', group: 'car', unit: 'xe', electric: true, steps: electric(0.01, 0.04) },
  { id: 'ev-pickup', label: 'Pick-up, VAN chạy điện', group: 'car', unit: 'xe', electric: true, steps: electric(0.02, 0.07) },

  { id: 'motorbike', label: 'Mô tô trên 125 cm³', group: 'vehicle', unit: 'xe', steps: flat(0.2) },
  { id: 'aircraft', label: 'Máy bay', group: 'vehicle', unit: 'chiếc', steps: flat(0.3) },
  { id: 'yacht', label: 'Du thuyền', group: 'vehicle', unit: 'chiếc', steps: flat(0.3) },

  { id: 'petrol', label: 'Xăng khoáng', group: 'fuel', unit: 'lít', steps: fuel(0.1) },
  { id: 'e5', label: 'Xăng E5', group: 'fuel', unit: 'lít', steps: fuel(0.08) },
  { id: 'e10', label: 'Xăng E10', group: 'fuel', unit: 'lít', steps: fuel(0.07) },

  { id: 'air-conditioner', label: 'Điều hòa trên 24.000 đến 90.000 BTU', group: 'other', unit: 'chiếc', steps: flat(0.1) },
  { id: 'cards', label: 'Bài lá', group: 'other', unit: 'bộ', steps: flat(0.4) },
  { id: 'votive', label: 'Vàng mã, hàng mã', group: 'other', unit: 'sản phẩm', steps: flat(0.7) },

  { id: 'dance-club', label: 'Vũ trường', group: 'service', unit: 'lượt', steps: flat(0.4) },
  { id: 'massage-karaoke', label: 'Mát-xa, karaoke', group: 'service', unit: 'lượt', steps: flat(0.3) },
  { id: 'casino', label: 'Casino, trò chơi điện tử có thưởng', group: 'service', unit: 'lượt', steps: flat(0.35) },
  { id: 'betting', label: 'Đặt cược', group: 'service', unit: 'lượt', steps: flat(0.3) },
  { id: 'golf', label: 'Gôn', group: 'service', unit: 'lượt', steps: flat(0.2) },
  { id: 'lottery', label: 'Xổ số', group: 'service', unit: 'vé', steps: flat(0.15) },
];

// ===== HÀM =====

const money = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);

const findItem = (itemId: string) => EXCISE_ITEMS.find((i) => i.id === itemId);

const vatRateOf = (itemId: string, date: Date): number =>
  // Xăng trước 01/01/2027: không phải kê khai, tính nộp GTGT
  findItem(itemId)?.group === 'fuel' && date < VAT_REDUCTION_DATES.endExclusive ? 0 : VAT_RATES.standard;

export function getExciseRate(
  itemId: string,
  date: Date,
  powertrain: CarPowertrain = 'petrol'
): { rate: number; absolute: number } {
  const item = findItem(itemId);
  const step = item?.steps.filter((s) => date >= s.from).pop();
  if (!item || !step) return { rate: 0, absolute: 0 };
  const factor = item.group === 'car' && !item.electric ? CAR_POWERTRAIN_FACTOR[powertrain] : 1;
  // Làm tròn: 0,35 × 0,7 = 0,24499999999999997 trong số thực
  return { rate: Math.round(step.rate * factor * 1e4) / 1e4, absolute: step.absolute ?? 0 };
}

export function calculateExcise({ itemId, unitPrice, quantity, date, powertrain, fuelScenario }: ExciseInput): ExciseResult {
  const { rate, absolute } = getExciseRate(itemId, date, powertrain);
  const qty = money(quantity);
  const base = Math.round(money(unitPrice) * qty);
  const adValorem = Math.round(base * rate);
  const absoluteTax = Math.round(qty * absolute);
  const excise = adValorem + absoluteTax;
  // Mã xăng trùng mã ở biểu thuế bảo vệ môi trường; mặt hàng khác trả 0
  const environment = calculateEnvironmentTax({ itemId, quantity: qty, date, scenario: fuelScenario });
  const vatRate = vatRateOf(itemId, date);
  const beforeVat = base + excise + environment;
  const vat = Math.round(beforeVat * vatRate);
  return { rate, absolute, base, adValorem, absoluteTax, excise, environment, vatRate, vat, total: beforeVat + vat };
}

/**
 * Giá chưa thuế của một đơn vị, suy từ giá bán lẻ đã gồm TTĐB, GTGT (và thuế bảo vệ môi trường với xăng)
 */
export function basePriceFromRetail({ itemId, retailPrice, date, powertrain }: {
  itemId: string;
  retailPrice: number;
  date: Date;
  powertrain?: CarPowertrain;
}): number {
  const { rate, absolute } = getExciseRate(itemId, date, powertrain);
  const beforeVat = money(retailPrice) / (1 + vatRateOf(itemId, date));
  return Math.max(0, Math.round((beforeVat - absolute - getEnvironmentTaxRate(itemId, date)) / (1 + rate)));
}

/**
 * Giữ nguyên giá chưa thuế, tính thuế và giá bán lẻ dự kiến tại ngày 01/7 của từng năm
 * (năm đầu: ngày muộn hơn giữa fromDate và 01/7, không tính lùi về quá khứ)
 */
export function projectExcise({ itemId, retailPrice, quantity, fromDate, years, powertrain }: {
  itemId: string;
  retailPrice: number;
  quantity: number;
  fromDate: Date;
  years: number;
  powertrain?: CarPowertrain;
}): ExciseProjectionRow[] {
  const unitPrice = basePriceFromRetail({ itemId, retailPrice, date: fromDate, powertrain });
  return Array.from({ length: Math.floor(money(years)) }, (_, i) => {
    const year = fromDate.getFullYear() + i;
    const midYear = new Date(year, 6, 1);
    const date = fromDate > midYear ? fromDate : midYear;
    const input = { itemId, unitPrice, date, powertrain };
    return {
      year,
      date,
      retailPrice: calculateExcise({ ...input, quantity: 1 }).total,
      ...calculateExcise({ ...input, quantity }),
    };
  });
}
