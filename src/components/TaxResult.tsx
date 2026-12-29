"use client";

import { memo, useMemo, lazy, Suspense } from "react";
import {
  TaxResult as TaxResultType,
  formatCurrency,
  OtherIncomeTaxResult,
  AllowancesBreakdown,
} from "@/lib/taxCalculator";
import { PDFExportButton } from "@/components/PDFExport";

const PERCENT_FORMAT = new Intl.NumberFormat("vi-VN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const IncomeWaterfallChart = lazy(
  () => import("@/components/IncomeWaterfallChart"),
);

interface TaxResultProps {
  result: TaxResultType;
  otherIncomeTax?: OtherIncomeTaxResult | null;
  declaredSalary?: number;
}

function TaxResultComponent({
  result,
  otherIncomeTax,
  declaredSalary,
}: TaxResultProps) {
  const hasOtherIncome = otherIncomeTax && otherIncomeTax.totalIncome > 0;
  // Thuế GTGT cho thuê tài sản không phải thuế TNCN → tách riêng
  const otherVAT = hasOtherIncome ? otherIncomeTax.rental.taxVAT : 0;

  // Check if using declared salary for insurance
  const hasDeclaredSalary =
    declaredSalary !== undefined && declaredSalary !== result.grossIncome;

  return (
    <div className="space-y-6">
      {/* Notice about declared salary */}
      {hasDeclaredSalary && (
        <div className="bg-seal/5 border-l-4 border-seal/30 p-4 rounded-r-lg">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg
                className="h-5 w-5 text-seal"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-primary-700">
                <span className="font-medium">Lưu ý:</span> Bảo hiểm tính trên
                lương khai báo{" "}
                <span className="font-semibold">
                  {formatCurrency(declaredSalary)}
                </span>
                , nhưng thuế TNCN vẫn tính trên lương thực tế{" "}
                <span className="font-semibold">
                  {formatCurrency(result.grossIncome)}
                </span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* PDF Export button */}
      <div className="flex justify-end">
        <PDFExportButton
          result={result}
          otherIncomeTax={otherIncomeTax}
          declaredSalary={declaredSalary}
        />
      </div>

      {/* Other income summary: kỳ theo số đã nhập từng khoản, không cộng với lương tháng */}
      {hasOtherIncome && (
        <div className="bg-primary-700 rounded-xl p-6 text-white">
          <div className="flex items-center gap-3 mb-2">
            <svg
              className="w-8 h-8"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            <h3 className="text-xl font-bold">Thu nhập khác</h3>
          </div>
          <p className="text-primary-100 text-xs mb-4">
            Theo số tiền đã nhập cho từng khoản (cho thuê tài sản tính theo
            năm), tính riêng, không cộng với lương tháng.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-primary-100 text-sm">Tổng thu nhập</div>
              <div className="text-2xl font-bold font-mono tabular-nums">
                {formatCurrency(otherIncomeTax.totalIncome)}
              </div>
            </div>
            <div>
              <div className="text-primary-100 text-sm">Thuế TNCN</div>
              <div className="text-2xl font-bold font-mono tabular-nums">
                {formatCurrency(otherIncomeTax.totalTax - otherVAT)}
              </div>
              {otherVAT > 0 && (
                <div className="text-primary-100 text-xs mt-1">
                  + thuế GTGT cho thuê {formatCurrency(otherVAT)}
                </div>
              )}
            </div>
            <div>
              <div className="text-primary-100 text-sm">Thực nhận</div>
              <div className="text-2xl font-bold font-mono tabular-nums">
                {formatCurrency(otherIncomeTax.totalNet)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Kết quả chi tiết */}
      <div className="card border-2 border-primary-200 bg-primary-50/30">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-3 h-3 rounded-full bg-primary-500"></div>
          <h3 className="text-lg font-bold text-primary-700">Kết quả tính thuế</h3>
          <span className="text-xs bg-primary-100 text-primary-700 px-2 py-1 rounded-full">
            Luật 109/2025 – 5 bậc
          </span>
        </div>
        <ResultDetails
          result={result}
          colorClass="text-primary-600"
          declaredSalary={declaredSalary}
        />
      </div>

      {/* Chi tiết biểu thuế */}
      <TaxBreakdown
        result={result}
        title="Chi tiết các bậc thuế"
        colorClass="bg-primary-500"
      />

      {/* Biểu đồ dòng tiền (Waterfall Chart) */}
      <Suspense
        fallback={
          <div className="card mt-6 animate-pulse">
            <div className="h-6 bg-primary-100 rounded w-48 mb-4"></div>
            <div className="h-[320px] bg-primary-50 rounded"></div>
          </div>
        }
      >
        <IncomeWaterfallChart result={result} label="Thuế TNCN" />
      </Suspense>
    </div>
  );
}

// Memoize ResultDetails to prevent unnecessary re-renders
const ResultDetails = memo(function ResultDetails({
  result,
  colorClass,
  declaredSalary,
}: {
  result: TaxResultType;
  colorClass: string;
  declaredSalary?: number;
}) {
  const { insuranceDetail, allowancesBreakdown } = result;
  const hasInsurance = result.insuranceDeduction > 0;
  const hasDeclaredSalary =
    declaredSalary !== undefined && declaredSalary !== result.grossIncome;
  const hasAllowances = allowancesBreakdown && allowancesBreakdown.total > 0;
  const effectiveRate = Number.isFinite(result.effectiveRate)
    ? result.effectiveRate
    : 0;
  const taxAmount = Number.isFinite(result.taxAmount) ? result.taxAmount : 0;
  const netIncome = Number.isFinite(result.netIncome) ? result.netIncome : 0;
  const taxableIncome = Number.isFinite(result.taxableIncome)
    ? result.taxableIncome
    : 0;
  const grossIncome = Number.isFinite(result.grossIncome)
    ? result.grossIncome
    : 0;
  const personalDeduction = Number.isFinite(result.personalDeduction)
    ? result.personalDeduction
    : 0;
  const dependentDeduction = Number.isFinite(result.dependentDeduction)
    ? result.dependentDeduction
    : 0;
  const otherDeductions = Number.isFinite(result.otherDeductions)
    ? result.otherDeductions
    : 0;
  const insuranceDeduction = Number.isFinite(result.insuranceDeduction)
    ? result.insuranceDeduction
    : 0;

  const items: Array<{
    label: string;
    value: number;
    isHeader?: boolean;
    isPositive?: boolean;
    isSubItem?: boolean;
  }> = [{ label: "Thu nhập gộp", value: grossIncome }];

  // Thêm chi tiết phụ cấp nếu có
  if (hasAllowances) {
    items.push({
      label: "Phụ cấp",
      value: allowancesBreakdown.total,
      isHeader: true,
      isPositive: true,
    });
    if (allowancesBreakdown.taxExempt > 0) {
      items.push({
        label: "  └ Miễn thuế",
        value: allowancesBreakdown.taxExempt,
        isPositive: true,
        isSubItem: true,
      });
    }
    if (allowancesBreakdown.taxable > 0) {
      items.push({
        label: "  └ Chịu thuế",
        value: allowancesBreakdown.taxable,
        isPositive: true,
        isSubItem: true,
      });
    }
  }

  // Thêm chi tiết bảo hiểm nếu có
  if (hasInsurance) {
    items.push({
      label: hasDeclaredSalary
        ? `Bảo hiểm (trên ${formatCurrency(declaredSalary)})`
        : "Bảo hiểm",
      value: -insuranceDeduction,
      isHeader: true,
    });
    if (insuranceDetail.bhxh > 0) {
      items.push({ label: "  └ BHXH (8%)", value: -insuranceDetail.bhxh });
    }
    if (insuranceDetail.bhyt > 0) {
      items.push({ label: "  └ BHYT (1,5%)", value: -insuranceDetail.bhyt });
    }
    if (insuranceDetail.bhtn > 0) {
      items.push({ label: "  └ BHTN (1%)", value: -insuranceDetail.bhtn });
    }
  }

  items.push(
    { label: "Giảm trừ bản thân", value: -personalDeduction },
    { label: "Giảm trừ người phụ thuộc", value: -dependentDeduction },
  );

  if (otherDeductions > 0) {
    items.push({ label: "Giảm trừ khác", value: -otherDeductions });
  }

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={index} className="flex justify-between text-sm">
          <span
            className={
              item.isHeader ? "text-primary-600 font-medium" : "text-primary-500"
            }
          >
            {item.label}
          </span>
          <span
            className={
              item.isPositive
                ? item.isSubItem
                  ? "text-rise"
                  : "font-medium text-rise"
                : item.value < 0
                  ? "text-primary-400"
                  : "font-medium"
            }
          >
            {item.isPositive ? "+" : ""}
            {formatCurrency(item.value)}
          </span>
        </div>
      ))}

      <div className="border-t pt-3 mt-3">
        <div className="flex justify-between text-sm">
          <span className="text-primary-500">Thu nhập tính thuế</span>
          <span className="font-medium">{formatCurrency(taxableIncome)}</span>
        </div>
      </div>

      <div className="bg-primary-50 rounded-lg p-4 mt-4">
        <div className="flex justify-between items-center">
          <span className="font-medium text-primary-600">Thuế TNCN phải nộp</span>
          <span
            className={`text-2xl font-bold font-mono tabular-nums ${colorClass}`}
          >
            {formatCurrency(taxAmount)}
          </span>
        </div>
        <div className="flex justify-between text-sm mt-2 text-primary-400">
          <span>Thuế suất thực tế</span>
          <span>{PERCENT_FORMAT.format(effectiveRate)}%</span>
        </div>
      </div>

      <div className="border-t pt-3 mt-3">
        <div className="flex justify-between">
          <span className="font-medium text-primary-600">Thu nhập thực nhận</span>
          <span className="text-xl font-bold text-rise font-mono tabular-nums">
            {formatCurrency(netIncome)}
          </span>
        </div>
      </div>
    </div>
  );
});

// Memoize TaxBreakdown to prevent unnecessary re-renders
const TaxBreakdown = memo(function TaxBreakdown({
  result,
  title,
  colorClass,
}: {
  result: TaxResultType;
  title: string;
  colorClass: string;
}) {
  const safeBreakdown = result.taxBreakdown ?? [];
  const safeTaxAmount = Number.isFinite(result.taxAmount)
    ? result.taxAmount
    : 0;
  if (safeBreakdown.length === 0) {
    return (
      <div className="card">
        <h4 className="font-semibold text-primary-700 mb-4">{title}</h4>
        <p className="text-primary-400 text-center py-4">Không phải nộp thuế</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h4 className="font-semibold text-primary-700 mb-4">{title}</h4>
      <div className="space-y-2">
        {safeBreakdown.map((item, index) => (
          <div key={index} className="flex items-center gap-3">
            <div
              className={`w-2 h-8 rounded-full ${colorClass}`}
              style={{ opacity: 0.3 + index * 0.15 }}
            ></div>
            <div className="flex-1">
              <div className="flex justify-between text-sm">
                <span className="text-primary-500">
                  Bậc {item.bracket} ({(item.rate * 100).toFixed(0)}%)
                </span>
                <span className="font-medium">
                  {formatCurrency(item.taxAmount)}
                </span>
              </div>
              <div className="text-xs text-primary-400">
                {formatCurrency(item.taxableAmount)} ×{" "}
                {(item.rate * 100).toFixed(0)}%
              </div>
            </div>
          </div>
        ))}
        <div className="border-t pt-2 mt-2">
          <div className="flex justify-between font-semibold">
            <span>Tổng thuế</span>
            <span>{formatCurrency(safeTaxAmount)}</span>
          </div>
        </div>
      </div>
    </div>
  );
});

// Export memoized TaxResult component
export default memo(TaxResultComponent);
