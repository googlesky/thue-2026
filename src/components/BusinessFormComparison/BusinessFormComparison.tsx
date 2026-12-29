'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  compareBusinessForms,
  getOwnerSocialInsuranceAnnual,
  BUSINESS_FORM_INFO,
  BUSINESS_CATEGORIES,
  BusinessCategory,
  formatPercent,
} from '@/lib/businessFormComparisonCalculator';
import {
  formatRate,
  formatTy,
  getPercentageMethodMaxRevenue,
  getTaxMethodLabel,
  getDefaultBusinessYear,
  getBusinessPitReductionRate,
} from '@/lib/householdBusinessTaxCalculator';
import { getSelfHealthInsuranceAnnual } from '@/lib/freelancerCalculator';
import { formatNumber, parseCurrency, getReferenceDate, RegionType, CASUAL_WITHHOLDING_RATE } from '@/lib/taxCalculator';
import { parseCurrencyInput, CurrencyInputIssues } from '@/utils/inputSanitizers';
import Tooltip from '@/components/ui/Tooltip';
import { BusinessFormComparisonTabState } from '@/lib/snapshotTypes';
import { CompareBars, Verdict } from '@/components/ui/CompareBars';
import DetailTable from '@/components/YearlyComparison/YearlySummary';

interface BusinessFormComparisonProps {
  tabState?: BusinessFormComparisonTabState;
  onTabStateChange?: (state: BusinessFormComparisonTabState) => void;
}

const DEFAULT_EXPENSE_RATIO = 0.3;
const YEARS = [2026, 2027, 2028];

// Info icon component
function InfoIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

export function BusinessFormComparison({ tabState, onTabStateChange }: BusinessFormComparisonProps) {
  // Initialize state
  const [annualRevenueInput, setAnnualRevenueInput] = useState<string>(
    tabState?.annualRevenue?.toString() ?? '500000000'
  );
  const [businessCategory, setBusinessCategory] = useState<BusinessCategory>(
    tabState?.businessCategory ?? 'services'
  );
  const [region, setRegion] = useState<RegionType>(tabState?.region ?? 1);
  const [dependents, setDependents] = useState<number>(tabState?.dependents ?? 0);
  const [hasSelfInsurance, setHasSelfInsurance] = useState<boolean>(
    tabState?.hasSelfInsurance ?? true
  );
  const [expenseRatio, setExpenseRatio] = useState<number>(tabState?.expenseRatio ?? DEFAULT_EXPENSE_RATIO);
  // undefined: theo mặc định, không ghi vào link chia sẻ
  const [year, setYear] = useState<number | undefined>(
    YEARS.includes(tabState?.year ?? 0) ? tabState?.year : undefined
  );
  const shownYear = year ?? getDefaultBusinessYear();
  const [revenueWarning, setRevenueWarning] = useState<string | null>(null);

  const selfInsuranceAnnual = getSelfHealthInsuranceAnnual(getReferenceDate(shownYear));

  // Update parent state
  const updateTabState = useCallback(() => {
    if (onTabStateChange) {
      onTabStateChange({
        annualRevenue: parseCurrency(annualRevenueInput),
        businessCategory,
        region,
        dependents,
        hasSelfInsurance,
        expenseRatio,
        year,
      });
    }
  }, [annualRevenueInput, businessCategory, region, dependents, hasSelfInsurance, expenseRatio, year, onTabStateChange]);

  // Computed during render so the static HTML already has the answer
  const result = useMemo(() => {
    const annualRevenue = parseCurrency(annualRevenueInput);
    return annualRevenue > 0
      ? compareBusinessForms({
          annualRevenue,
          expenseRatio,
          businessCategory,
          region,
          dependents,
          hasSelfInsurance,
          year: shownYear,
        })
      : null;
  }, [annualRevenueInput, businessCategory, region, dependents, hasSelfInsurance, expenseRatio, shownYear]);

  useEffect(() => {
    updateTabState();
  }, [updateTabState]);

  // Handle revenue input
  const handleRevenueChange = (value: string) => {
    const MAX_REVENUE = 100_000_000_000; // 100 tỷ
    const parsed = parseCurrencyInput(value, { max: MAX_REVENUE });
    setAnnualRevenueInput(parsed.value.toString());
    setRevenueWarning(buildWarning(parsed.issues, MAX_REVENUE));
  };

  const buildWarning = (issues: CurrencyInputIssues, max?: number): string | null => {
    const messages: string[] = [];
    if (issues.negative) messages.push('Không hỗ trợ số âm.');
    if (issues.decimal) messages.push('Không hỗ trợ số thập phân.');
    if (issues.overflow && max) messages.push(`Giá trị tối đa ${formatNumber(max)} VNĐ.`);
    return messages.length ? messages.join(' ') : null;
  };

  const revenue = parseCurrency(annualRevenueInput);
  const expensePct = Math.round(expenseRatio * 100);
  const money = (value: number) => formatNumber(Math.round(value) || 0); // no "-0"

  // One entry per form; every number is a numeric field of the calculation result
  const forms = result
    ? [
        {
          id: 'employee',
          name: BUSINESS_FORM_INFO.employee.name,
          net: result.employee.netIncome,
          insurance: result.employee.insuranceEmployee,
          tax: result.employee.taxAmount,
          expenses: 0,
          rate: result.employee.effectiveTaxRate,
        },
        {
          id: 'freelancer',
          name: BUSINESS_FORM_INFO.freelancer.name,
          net: result.freelancer.netIncome,
          insurance: result.freelancer.selfInsurance,
          tax: result.freelancer.finalTax,
          expenses: result.freelancer.expenses,
          rate: result.freelancer.effectiveTaxRate,
        },
        {
          id: 'household',
          name: BUSINESS_FORM_INFO.household.name,
          net: result.householdBusiness.netIncome,
          insurance: result.householdBusiness.selfInsurance + result.householdBusiness.compulsoryInsurance,
          tax: result.householdBusiness.totalTax,
          expenses: result.householdBusiness.expenses,
          rate: result.householdBusiness.effectiveTaxRate,
        },
      ]
    : [];
  const [top, next] = [...forms].sort((a, b) => b.net - a.net);

  // Only freelancer and household deduct expenses: an employee against either of them is not like for like
  const uneven = !!top && expensePct > 0 && (top.id === 'employee' || next.id === 'employee');
  const sentence = () => {
    const gap = Math.round(top.net - next.net);
    const nextName = next.name.toLowerCase();
    if (gap === 0) return `${top.name} và ${nextName} còn lại bằng nhau: ${money(top.net)} đ/năm.`;
    // A negative runner-up is a loss: say so instead of "ahead by more than the whole amount"
    const answer = next.net < 0
      ? `${top.name} còn lại ${money(top.net)}\u00a0đ/năm, còn ${nextName} lỗ ${money(-next.net)}\u00a0đ`
      : `${top.name} còn lại ${money(top.net)}\u00a0đ/năm, hơn ${nextName} ${money(gap)}\u00a0đ`;
    if (uneven) {
      return `${answer}, nhưng chưa ngang nền: làm công không bị trừ chi phí ${expensePct}% doanh thu.`;
    }
    return expensePct > 0 ? `${answer} (cả hai đã trừ chi phí ${expensePct}% doanh thu).` : `${answer}.`;
  };

  return (
    <div className="card p-3 sm:p-6">
      <div className="mb-4">
        <h2 className="text-xl font-bold text-primary-700">So sánh hình thức kinh doanh</h2>
        <p className="text-sm text-primary-400">Lương, freelancer hay hộ kinh doanh</p>
      </div>

      {result ? (
        <Verdict
          why={
            expensePct === 0
              ? 'Chưa tính giá trị lương hưu, thai sản của BHXH.'
              : uneven
                ? 'Đặt chi phí tự chịu về 0% để so cùng nền. Lương hưu, thai sản của BHXH cũng chưa tính thành tiền.'
                : `Freelancer và hộ kinh doanh đã trừ chi phí tự chịu ${expensePct}% doanh thu; làm công không có khoản này.`
          }
        >
          {sentence()}
        </Verdict>
      ) : (
        <Verdict>Nhập doanh thu hoặc thu nhập cả năm để so sánh.</Verdict>
      )}

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 lg:col-span-4">
      {/* Input Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
        {/* Annual Revenue */}
        <div className="min-w-0 sm:col-span-2 lg:col-span-1">
          <label className="flex items-center gap-1 text-sm font-medium text-primary-600 mb-2">
            <span>Doanh thu/Thu nhập năm (VNĐ)</span>
            <Tooltip content="Tổng thu nhập hoặc doanh thu dự kiến trong 1 năm">
              <span className="text-primary-400 hover:text-primary-700 cursor-help">
                <InfoIcon />
              </span>
            </Tooltip>
          </label>
          <input
            type="text"
            inputMode="numeric"
            value={revenue > 0 ? formatNumber(revenue) : ''}
            onChange={(e) => handleRevenueChange(e.target.value)}
            className="input-field font-data text-lg font-semibold"
            placeholder="Nhập doanh thu/năm"
          />
          {revenueWarning && (
            <p className="text-xs text-seal mt-1">{revenueWarning}</p>
          )}
        </div>

        {/* Business Category */}
        <div>
          <label className="flex items-center gap-1 text-sm font-medium text-primary-600 mb-2">
            <span>Ngành nghề</span>
            <Tooltip content="Ngành nghề ảnh hưởng đến thuế suất hộ kinh doanh">
              <span className="text-primary-400 hover:text-primary-700 cursor-help">
                <InfoIcon />
              </span>
            </Tooltip>
          </label>
          <select
            value={businessCategory}
            onChange={(e) => setBusinessCategory(e.target.value as BusinessCategory)}
            className="input-field"
          >
            {BUSINESS_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Dependents */}
        <div>
          <label className="flex items-center gap-1 text-sm font-medium text-primary-600 mb-2">
            <span>Người phụ thuộc</span>
            <Tooltip content="Được giảm trừ khi tính thuế tiền lương, tiền công (nhân viên và freelancer); không áp dụng cho thuế hộ kinh doanh">
              <span className="text-primary-400 hover:text-primary-700 cursor-help">
                <InfoIcon />
              </span>
            </Tooltip>
          </label>
          <input
            type="number"
            value={dependents}
            onChange={(e) => setDependents(Math.max(0, parseInt(e.target.value) || 0))}
            className="input-field"
            min="0"
            max="10"
          />
        </div>
      </div>

      {/* Options */}
      <div className="flex flex-col items-start gap-1 mt-3">
        <label className="flex items-center gap-2 min-h-[44px] cursor-pointer">
          <input
            type="checkbox"
            checked={hasSelfInsurance}
            onChange={(e) => setHasSelfInsurance(e.target.checked)}
            className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
          />
          <span className="text-sm text-primary-600">
            Tự mua BHYT (~{(selfInsuranceAnnual / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} triệu/năm)
          </span>
        </label>

        <label className="flex flex-wrap items-center gap-2 min-h-[44px] text-sm text-primary-600">
          <span>Chi phí tự chịu, % doanh thu (freelancer, hộ KD):</span>
          <input
            type="number"
            min={0}
            max={100}
            value={Math.round(expenseRatio * 100) || ''}
            placeholder="0"
            onChange={(e) => setExpenseRatio(Math.min(100, Math.max(0, parseInt(e.target.value) || 0)) / 100)}
            className="font-data w-20 min-h-[44px] text-sm border border-line rounded-lg bg-white px-2 py-1"
          />
        </label>

        <label className="flex flex-wrap items-center gap-2 min-h-[44px] text-sm text-primary-600">
          <span>Kỳ tính thuế:</span>
          <select
            value={shownYear}
            onChange={(e) => setYear(Number(e.target.value))}
            className="min-h-[44px] text-sm border border-line rounded-lg bg-white px-2 py-1"
          >
            {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>

        <div className="flex items-center gap-2 min-h-[44px]">
          <span className="text-sm text-primary-600">Vùng:</span>
          <select
            value={region}
            onChange={(e) => setRegion(parseInt(e.target.value) as RegionType)}
            className="min-h-[44px] text-sm border border-line rounded-lg bg-white px-2 py-1"
          >
            <option value={1}>Vùng I</option>
            <option value={2}>Vùng II</option>
            <option value={3}>Vùng III</option>
            <option value={4}>Vùng IV</option>
          </select>
        </div>
      </div>
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-8">
          {result && (
            <>
              <CompareBars
                caption="Doanh thu cả năm của từng hình thức, chia thành thực nhận, bảo hiểm, thuế và chi phí"
                better="higher"
                legend={[
                  { key: 'net', label: 'Thực nhận' },
                  { key: 'insurance', label: 'Bảo hiểm' },
                  { key: 'tax', label: 'Thuế' },
                  ...(expensePct > 0 ? [{ key: 'expenses', label: 'Chi phí tự chịu' }] : []),
                ]}
                rows={forms.map((f) => ({
                  label: f.name,
                  note: expensePct === 0 ? undefined : f.id === 'employee' ? 'không trừ chi phí' : `trừ chi phí ${expensePct}%`,
                  segments: [
                    { key: 'net', value: Math.max(0, f.net) },
                    { key: 'insurance', value: f.insurance },
                    { key: 'tax', value: f.tax },
                    { key: 'expenses', value: f.expenses },
                  ],
                  value: f.net,
                  delta: f.id === 'employee' ? undefined : Math.round(f.net - result.employee.netIncome),
                  emphasis: !uneven && f.id === top.id,
                }))}
              />

              <DetailTable
                best={uneven ? undefined : forms.findIndex((f) => f.id === top.id)}
                columns={forms.map((f) => f.name)}
                rows={[
                  { label: 'Doanh thu/thu nhập', values: forms.map(() => money(revenue)) },
                  { label: 'Chi phí tự chịu', values: forms.map((f) => money(-f.expenses)) },
                  { label: 'Bảo hiểm', values: forms.map((f) => money(-f.insurance)) },
                  { label: 'Thuế TNCN', values: [money(-result.employee.taxAmount), money(-result.freelancer.finalTax), money(-result.householdBusiness.pitTax)] },
                  { label: 'Thuế GTGT', values: ['–', '–', money(-result.householdBusiness.vatTax)] },
                  { label: 'Thực nhận cả năm', strong: true, values: forms.map((f) => money(f.net)) },
                  { label: 'Thuế suất thực tế', values: forms.map((f) => formatPercent(f.rate)) },
                  { label: `Tạm khấu trừ ${formatRate(CASUAL_WITHHOLDING_RATE)}`, values: ['–', money(result.freelancer.withholdingTax), '–'] },
                  {
                    label: result.freelancer.settlement >= 0 ? 'Quyết toán: nộp thêm' : 'Quyết toán: được hoàn',
                    values: ['–', money(Math.abs(result.freelancer.settlement)), '–'],
                  },
                ]}
              />
              <p className="text-xs text-primary-400">
                {result.householdBusiness.isExempt
                  ? 'Hộ kinh doanh không nộp TNCN, GTGT vì doanh thu không quá 1 tỷ đồng/năm.'
                  : `Hộ kinh doanh tính TNCN theo: ${getTaxMethodLabel(result.householdBusiness.method, result.householdBusiness.year)}. Bảo hiểm của hộ gồm ${money(result.householdBusiness.compulsoryInsurance)} đ BHXH bắt buộc của chủ hộ, mức thấp nhất.`}
              </p>

              <details>
                <summary className="min-h-[44px] cursor-pointer py-3 font-semibold text-primary-700">
                  Ưu, nhược điểm từng hình thức
                </summary>
          {/* Pros and Cons */}
          <div className="mt-2 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-4">
            {([
              ['employee', result.employee.prosCons],
              ['freelancer', result.freelancer.prosCons],
              ['household', result.householdBusiness.prosCons],
            ] as const).map(([form, prosCons]) => (
              <div key={form} className="rounded-lg border border-line p-4">
                <h4 className="font-semibold text-primary-700 mb-3">
                  {BUSINESS_FORM_INFO[form].name}: ưu/nhược điểm
                </h4>
                <div className="space-y-2 text-sm">
                  {prosCons.pros.slice(0, 3).map((pro, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <span className="text-rise mt-0.5" aria-label="Ưu điểm">✓</span>
                      <span className="text-primary-500">{pro}</span>
                    </div>
                  ))}
                  {prosCons.cons.slice(0, 2).map((con, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <span className="text-seal mt-0.5" aria-label="Nhược điểm">✗</span>
                      <span className="text-primary-500">{con}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
              </details>
            </>
          )}
        </div>
      </div>

      {/* Legal Note */}
      <div className="mt-6 p-4 bg-seal/5 border border-seal/20 rounded-[10px]">
        <h4 className="font-semibold text-primary-700 mb-2">
          Lưu ý quan trọng
        </h4>
        <ul className="text-sm text-primary-500 space-y-1">
          <li>• Kết quả chỉ mang tính tham khảo, cần tư vấn chuyên gia trước khi quyết định.</li>
          <li>• Hộ kinh doanh có doanh thu ≤ 1 tỷ/năm không nộp TNCN, GTGT (Luật 09/2026/QH16, NĐ 141/2026/NĐ-CP) nhưng vẫn phải thông báo doanh thu chậm nhất 31/01 năm sau; trên 1 tỷ: TNCN theo tỷ lệ % (doanh thu đến {formatTy(getPercentageMethodMaxRevenue(shownYear))}) hoặc 15–20% lợi nhuận, GTGT trên toàn bộ doanh thu.</li>
          <li>• Kỳ {shownYear}: {getBusinessPitReductionRate(shownYear, 0) > 0 ? 'hộ kinh doanh được giảm 30% thuế TNCN khi doanh thu năm đến 10 tỷ (NĐ 398/2026/NĐ-CP)' : 'không còn giảm 30% thuế TNCN kinh doanh'}; {shownYear === 2026 ? 'tỷ lệ GTGT được giảm 20% với ngành được giảm' : 'tỷ lệ GTGT không còn được giảm 20%'}.</li>
          <li>• Freelancer (không đăng ký kinh doanh) bị tạm khấu trừ 10% khoản chi từ 5 triệu đồng/lần; cuối năm quyết toán theo biểu lũy tiến 5 bậc, được giảm trừ gia cảnh, không được trừ chi phí (NĐ 253/2026/NĐ-CP Điều 8.2.c). Giả định mỗi lần chi trả từ 5 triệu đồng.</li>
          <li>• Doanh nghiệp có doanh thu kỳ trước liền kề không quá 1 tỷ được miễn thuế TNDN từ kỳ tính thuế 2026; doanh nghiệp mới xét doanh thu trong năm (Luật 09/2026/QH16 Điều 3, NĐ 141/2026/NĐ-CP).</li>
          <li>• Chủ hộ có doanh thu trên 1 tỷ/năm phải đóng BHXH bắt buộc 25% mức thu nhập tự chọn (Luật BHXH 41/2024/QH15, CV 2220/BHXH-QLT). Kết quả đã trừ theo mức thấp nhất: {formatNumber(getOwnerSocialInsuranceAnnual(shownYear))} đ cho năm {shownYear}. Người đang hưởng lương hưu hoặc đã đủ tuổi nghỉ hưu không thuộc diện này; người đồng thời đi làm có BHXH theo quy định riêng của Chính phủ.</li>
          <li>• BHXH là quyền lợi quan trọng, cần cân nhắc kỹ trước khi từ bỏ.</li>
        </ul>
      </div>
    </div>
  );
}

export default BusinessFormComparison;
