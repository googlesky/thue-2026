/**
 * Thuế nhập khẩu hàng hóa và các thuế thu ở khâu nhập khẩu
 *
 * Căn cứ pháp lý:
 * - Luật Thuế xuất khẩu, thuế nhập khẩu 107/2016/QH13; Nghị định 134/2016/NĐ-CP
 * - Nghị định 417/2026/NĐ-CP Điều 12 (hàng mua qua sàn thương mại điện tử, từ 01/3/2027)
 * - Quyết định 01/2025/QĐ-TTg (bỏ miễn GTGT hàng giá trị nhỏ từ 18/02/2025)
 *
 * NK = trị giá hải quan × %NK; TTĐB = (trị giá + NK) × %TTĐB; GTGT = (trị giá + NK + TTĐB + BVMT) × %GTGT.
 */

import { VAT_RATES, isVATReductionPeriod } from '@/lib/vatCalculator';

// ===== TYPES, DỮ LIỆU =====

export type ImportChannel = 'standard' | 'express' | 'ecommerce';

export const IMPORT_CHANNEL_LABELS: Record<ImportChannel, string> = {
  standard: 'Nhập khẩu thông thường',
  express: 'Chuyển phát nhanh',
  ecommerce: 'Mua qua sàn thương mại điện tử',
};

export const SMALL_PARCEL_VALUE = 1_000_000;
export const SMALL_PARCEL_DUTY = 100_000;
export const ECOMMERCE_YEARLY_EXEMPT_LIMIT = 48_000_000;
export const ECOMMERCE_RULE_DATE = new Date(2027, 2, 1);

export interface ImportTaxInput {
  customsValue: number;
  dutyRate: number; // 0,2 = 20%
  exciseRate?: number;
  environmentTax?: number; // số tiền thuế BVMT
  vatReduced: boolean; // hàng thuộc nhóm được giảm GTGT
  channel: ImportChannel;
  exemptedThisYear?: number; // trị giá đã được miễn trong năm (sàn TMĐT)
  date: Date;
}

export interface ImportTaxResult {
  dutyBeforeExemption: number;
  duty: number;
  dutyExempt: boolean;
  exemptReason?: string;
  excise: number;
  environmentTax: number;
  vatRate: number;
  vat: number;
  totalTax: number;
  landedCost: number;
}

// ===== HÀM =====

const money = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);

export function calculateImportTax({
  customsValue,
  dutyRate,
  exciseRate = 0,
  environmentTax = 0,
  vatReduced,
  channel,
  exemptedThisYear = 0,
  date,
}: ImportTaxInput): ImportTaxResult {
  const value = Math.round(money(customsValue));
  const dutyBeforeExemption = Math.round(value * money(dutyRate));

  let exemptReason: string | undefined;
  if (channel === 'ecommerce' && date >= ECOMMERCE_RULE_DATE) {
    if (value <= SMALL_PARCEL_VALUE && money(exemptedThisYear) + value <= ECOMMERCE_YEARLY_EXEMPT_LIMIT) {
      exemptReason = 'Đơn hàng đến 1 triệu đồng, tổng trị giá được miễn trong năm chưa quá 48 triệu đồng.';
    }
  } else if (channel !== 'standard') {
    if (value <= SMALL_PARCEL_VALUE) {
      exemptReason = 'Trị giá đến 1 triệu đồng.';
    } else if (dutyBeforeExemption <= SMALL_PARCEL_DUTY) {
      exemptReason = 'Số thuế nhập khẩu đến 100.000 đồng.';
    }
  }

  const dutyExempt = exemptReason !== undefined;
  const duty = dutyExempt ? 0 : dutyBeforeExemption;
  const excise = Math.round((value + duty) * money(exciseRate));
  const env = Math.round(money(environmentTax));
  const vatRate = vatReduced && money(exciseRate) === 0 && isVATReductionPeriod(date)
    ? VAT_RATES.reduced
    : VAT_RATES.standard;
  const vat = Math.round((value + duty + excise + env) * vatRate);
  const totalTax = duty + excise + env + vat;

  return {
    dutyBeforeExemption,
    duty,
    dutyExempt,
    exemptReason,
    excise,
    environmentTax: env,
    vatRate,
    vat,
    totalTax,
    landedCost: value + totalTax,
  };
}
