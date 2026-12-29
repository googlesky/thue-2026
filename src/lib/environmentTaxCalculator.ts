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

// ===== HÀM =====

export function getEnvironmentTaxRate(id: string, date: Date): number {
  const item = ENVIRONMENT_ITEMS.find((i) => i.id === id);
  if (!item) return 0;
  const rate = date < ENVIRONMENT_RATE_RESTORE_DATE ? item.rate2026 : item.rate2027;
  return Math.round(rate * (item.fossilShare ?? 1));
}

export function calculateEnvironmentTax({ itemId, quantity, date }: {
  itemId: string;
  quantity: number;
  date: Date;
}): number {
  const qty = Number.isFinite(quantity) && quantity > 0 ? quantity : 0;
  return Math.round(qty * getEnvironmentTaxRate(itemId, date));
}
