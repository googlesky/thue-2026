/**
 * Thuế bảo vệ môi trường
 *
 * Căn cứ pháp lý:
 * - Nghị quyết 579/2018/UBTVQH14 (biểu mức thuế, áp dụng lại từ 01/01/2027)
 * - Nghị quyết 109/2025/UBTVQH15, Nghị quyết 43/2026/NQ-CP (mức giảm đến hết 31/12/2026)
 * - Nghị quyết 19/2026/QH16 Điều 1, 2 (zero rate, extended to 31/12/2026 by NQ 43/2026/NQ-CP Điều 2)
 * Xăng pha etanol chỉ tính thuế trên phần xăng gốc hóa thạch.
 */

// ===== TYPES, DỮ LIỆU =====

export interface EnvironmentItem {
  id: string;
  label: string;
  unit: string;
  rate2026: number; // đồng trên một đơn vị, chưa nhân tỷ lệ hóa thạch
  rate2027: number;
  fossilShare?: number;
}

export const ENVIRONMENT_ITEMS: EnvironmentItem[] = [
  { id: 'petrol', label: 'Xăng khoáng', unit: 'lít', rate2026: 0, rate2027: 4_000 },
  { id: 'e5', label: 'Xăng E5', unit: 'lít', rate2026: 0, rate2027: 4_000, fossilShare: 0.95 },
  { id: 'e10', label: 'Xăng E10', unit: 'lít', rate2026: 0, rate2027: 4_000, fossilShare: 0.9 },
  { id: 'jet-fuel', label: 'Nhiên liệu bay', unit: 'lít', rate2026: 0, rate2027: 3_000 },
  { id: 'diesel', label: 'Dầu diesel', unit: 'lít', rate2026: 0, rate2027: 2_000 },
  { id: 'kerosene', label: 'Dầu hỏa', unit: 'lít', rate2026: 0, rate2027: 1_000 },
  { id: 'fuel-oil', label: 'Dầu mazut', unit: 'kg', rate2026: 0, rate2027: 2_000 },
  { id: 'lubricant', label: 'Dầu nhờn', unit: 'lít', rate2026: 1_000, rate2027: 2_000 },
  { id: 'grease', label: 'Mỡ nhờn', unit: 'kg', rate2026: 1_000, rate2027: 2_000 },
  { id: 'lignite', label: 'Than nâu', unit: 'tấn', rate2026: 15_000, rate2027: 15_000 },
  { id: 'anthracite', label: 'Than antraxit', unit: 'tấn', rate2026: 30_000, rate2027: 30_000 },
  { id: 'fat-coal', label: 'Than mỡ', unit: 'tấn', rate2026: 15_000, rate2027: 15_000 },
  { id: 'other-coal', label: 'Than đá khác', unit: 'tấn', rate2026: 15_000, rate2027: 15_000 },
  { id: 'hcfc', label: 'Dung dịch HCFC', unit: 'kg', rate2026: 5_000, rate2027: 5_000 },
  { id: 'plastic-bag', label: 'Túi ni lông', unit: 'kg', rate2026: 50_000, rate2027: 50_000 },
  { id: 'herbicide', label: 'Thuốc diệt cỏ hạn chế sử dụng', unit: 'kg', rate2026: 500, rate2027: 500 },
  { id: 'termiticide', label: 'Thuốc trừ mối hạn chế sử dụng', unit: 'kg', rate2026: 1_000, rate2027: 1_000 },
  { id: 'forest-preservative', label: 'Thuốc bảo quản lâm sản hạn chế sử dụng', unit: 'kg', rate2026: 1_000, rate2027: 1_000 },
  { id: 'warehouse-disinfectant', label: 'Thuốc khử trùng kho hạn chế sử dụng', unit: 'kg', rate2026: 1_000, rate2027: 1_000 },
];

export const ENVIRONMENT_RATE_RESTORE_DATE = new Date(2027, 0, 1);

export const ENVIRONMENT_TAX_DRAFT_NOTE =
  'Dự thảo nghị quyết của Chính phủ (Bộ Tài chính lấy ý kiến tháng 12/2026) có hai phương án cho giai đoạn 01/01 đến 31/3/2027: giữ mức 0 đồng với xăng, dầu (phương án Bộ Tài chính chọn), hoặc thu xăng 1.000 đồng/lít, dầu 0 đồng. Cả hai đều thu lại GTGT 10%. Số trên trang tính theo mức luật, chỉ đúng khi không có nghị quyết kéo dài; hãy đối chiếu văn bản mới nhất.';
// Last day of the period the draft resolution covers
export const ENVIRONMENT_TAX_DRAFT_UNTIL = new Date(2027, 2, 31);

// ===== FUEL SCENARIOS =====
// Draft rates are never used unless a scenario is asked for. The default is always the enacted law.

export type FuelScenarioId = 'law' | 'pa1' | 'pa2';

export interface FuelScenario {
  id: FuelScenarioId;
  label: string; // slip stamp and option label
  note: string; // one sentence shown when selected
  from?: Date; // override window
  until?: Date; // exclusive
  rates: Record<string, number>; // per-unit rate before fossilShare, by item id; empty for 'law'
}

const DRAFT_FROM = new Date(2027, 0, 1);
const DRAFT_UNTIL = new Date(2027, 3, 1);
const OIL_ZERO = { 'jet-fuel': 0, diesel: 0, kerosene: 0, 'fuel-oil': 0 };

export const FUEL_SCENARIOS: FuelScenario[] = [
  {
    id: 'law',
    label: 'Theo luật đã ban hành',
    note: 'Thuế môi trường 4.000 đ/lít xăng từ 01/01/2027 (Nghị quyết 579/2018), áp dụng khi không có nghị quyết kéo dài mức giảm.',
    rates: {},
  },
  {
    id: 'pa1',
    label: 'Dự thảo, phương án 1',
    note: 'Giữ thuế môi trường 0 đ đến hết 31/3/2027 (phương án Bộ Tài chính chọn).',
    from: DRAFT_FROM,
    until: DRAFT_UNTIL,
    rates: { petrol: 0, e5: 0, e10: 0, ...OIL_ZERO },
  },
  {
    id: 'pa2',
    label: 'Dự thảo, phương án 2',
    note: 'Thuế môi trường xăng 1.000 đ/lít, dầu 0 đ đến hết 31/3/2027.',
    from: DRAFT_FROM,
    until: DRAFT_UNTIL,
    rates: { petrol: 1_000, e5: 1_000, e10: 1_000, ...OIL_ZERO },
  },
];

// ===== HÀM =====

export function getEnvironmentTaxRate(id: string, date: Date, scenario: FuelScenarioId = 'law'): number {
  const item = ENVIRONMENT_ITEMS.find((i) => i.id === id);
  if (!item) return 0;
  const draft = FUEL_SCENARIOS.find((s) => s.id === scenario);
  const inWindow = !!draft?.from && !!draft.until && date >= draft.from && date < draft.until;
  const rate =
    (inWindow ? draft.rates[id] : undefined) ?? (date < ENVIRONMENT_RATE_RESTORE_DATE ? item.rate2026 : item.rate2027);
  return Math.round(rate * (item.fossilShare ?? 1));
}

export function calculateEnvironmentTax({ itemId, quantity, date, scenario }: {
  itemId: string;
  quantity: number;
  date: Date;
  scenario?: FuelScenarioId;
}): number {
  const qty = Number.isFinite(quantity) && quantity > 0 ? quantity : 0;
  return Math.round(qty * getEnvironmentTaxRate(itemId, date, scenario));
}
